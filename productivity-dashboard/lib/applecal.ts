import "server-only";
import ICAL from "ical.js";
import { createDAVClient } from "tsdav";
import { query } from "./db";
import { addDays, TIME_ZONE, todayISO } from "./dates";

/**
 * Read-only sync of Apple (iCloud) Calendar into the `external_events` table.
 * Uses CalDAV with an app-specific password (appleid.apple.com → Sign-In and Security → App-Specific Passwords).
 * Recurring events are expanded here, so the table holds one row per occurrence.
 */

const PAST_DAYS = 31;
const FUTURE_DAYS = 62;

export function appleCalendarConfigured() {
  return Boolean(process.env.ICLOUD_USERNAME && process.env.ICLOUD_APP_PASSWORD);
}

type Occurrence = {
  uid: string; calendar: string; color: string; title: string; location: string | null;
  start_date: string; end_date: string; start_time: string | null; end_time: string | null;
};

const localParts = (d: Date) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
};

function toOccurrence(
  base: { uid: string; calendar: string; color: string; title: string; location: string | null },
  start: ICAL.Time,
  end: ICAL.Time | null,
): Occurrence {
  if (start.isDate) {
    const s = start.toString().slice(0, 10);
    // DTEND of an all-day event is exclusive; store an inclusive end date.
    const e = end ? addDays(end.toString().slice(0, 10), -1) : s;
    return { ...base, start_date: s, end_date: e < s ? s : e, start_time: null, end_time: null };
  }
  const s = localParts(start.toJSDate());
  const e = end ? localParts(end.toJSDate()) : s;
  // An event ending exactly at midnight belongs to the previous day.
  const endDate = end && e.time === "00:00" && e.date > s.date ? addDays(e.date, -1) : e.date;
  return { ...base, start_date: s.date, end_date: endDate, start_time: s.time, end_time: end ? (e.time === "00:00" && e.date > s.date ? "24:00" : e.time) : null };
}

/** Expand one calendar object (an .ics file) into occurrences between `from` and `to` (YYYY-MM-DD, inclusive). */
export function expandIcs(ics: string, calendar: string, color: string, from: string, to: string): Occurrence[] {
  const comp = new ICAL.Component(ICAL.parse(ics));
  for (const tz of comp.getAllSubcomponents("vtimezone")) {
    const zone = new ICAL.Timezone(tz);
    if (!ICAL.TimezoneService.has(zone.tzid)) ICAL.TimezoneService.register(zone);
  }
  const vevents = comp.getAllSubcomponents("vevent");
  const masters = vevents.filter((v) => !v.hasProperty("recurrence-id"));
  const exceptions = vevents.filter((v) => v.hasProperty("recurrence-id"));
  const rangeStart = ICAL.Time.fromDateString(addDays(from, -1));
  const rangeEnd = ICAL.Time.fromDateString(addDays(to, 1));
  const out: Occurrence[] = [];

  for (const vevent of masters) {
    const event = new ICAL.Event(vevent);
    for (const ex of exceptions) {
      if (ex.getFirstPropertyValue("uid") === event.uid) event.relateException(ex);
    }
    if (String(vevent.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED") continue;
    const base = (e: ICAL.Event) => ({
      uid: e.uid, calendar, color, title: e.summary || "(No title)", location: e.location || null,
    });

    if (!event.isRecurring()) {
      out.push(toOccurrence(base(event), event.startDate, event.endDate));
      continue;
    }
    const it = event.iterator();
    let next: ICAL.Time | null;
    let guard = 0;
    while ((next = it.next()) && guard++ < 2000) {
      if (next.compare(rangeEnd) > 0) break;
      const d = event.getOccurrenceDetails(next);
      if (d.endDate.compare(rangeStart) < 0) continue;
      out.push(toOccurrence(base(d.item), d.startDate, d.endDate));
    }
  }
  // Orphan exceptions (a moved occurrence whose master isn't in this file).
  if (masters.length === 0) {
    for (const ex of exceptions) {
      const e = new ICAL.Event(ex);
      out.push(toOccurrence({ uid: e.uid, calendar, color, title: e.summary || "(No title)", location: e.location || null }, e.startDate, e.endDate));
    }
  }
  return out.filter((o) => o.end_date >= from && o.start_date <= to);
}

const hexColor = (c: unknown) => {
  const m = typeof c === "string" ? c.match(/#[0-9a-f]{6}/i) : null;
  return m ? m[0].toLowerCase() : "#8c9aa8";
};
const text = (v: unknown) => (typeof v === "string" ? v : v && typeof v === "object" && "_cdata" in v ? String((v as { _cdata: unknown })._cdata) : "");

export type SyncResult = { ok: boolean; calendars: string[]; events: number; error?: string };

export async function syncAppleCalendar(): Promise<SyncResult> {
  if (!appleCalendarConfigured()) return { ok: false, calendars: [], events: 0, error: "Not set up" };
  const today = todayISO();
  const from = addDays(today, -PAST_DAYS);
  const to = addDays(today, FUTURE_DAYS);
  try {
    const client = await createDAVClient({
      serverUrl: process.env.ICLOUD_CALDAV_URL || "https://caldav.icloud.com",
      credentials: { username: process.env.ICLOUD_USERNAME!, password: process.env.ICLOUD_APP_PASSWORD! },
      authMethod: "Basic",
      defaultAccountType: "caldav",
    });
    const calendars = (await client.fetchCalendars()).filter(
      (c) => !c.components || c.components.includes("VEVENT"),
    );
    const occurrences: Occurrence[] = [];
    const names: string[] = [];
    for (const cal of calendars) {
      const name = text(cal.displayName) || "Calendar";
      names.push(name);
      const objects = await client.fetchCalendarObjects({
        calendar: cal,
        timeRange: { start: `${from}T00:00:00Z`, end: `${addDays(to, 1)}T23:59:59Z` },
      });
      for (const obj of objects) {
        if (!obj.data) continue;
        try {
          occurrences.push(...expandIcs(obj.data, name, hexColor(cal.calendarColor), from, to));
        } catch {
          // Skip a single unreadable event rather than failing the whole sync.
        }
      }
    }

    // Replace the synced window.
    await query(`DELETE FROM external_events WHERE end_date >= $1::date AND start_date <= $2::date`, [from, to]);
    for (let i = 0; i < occurrences.length; i += 200) {
      const chunk = occurrences.slice(i, i + 200);
      const params: unknown[] = [];
      const rows = chunk.map((o, j) => {
        params.push(o.uid, o.calendar, o.color, o.title.slice(0, 300), o.location?.slice(0, 300) ?? null, o.start_date, o.end_date, o.start_time, o.end_time);
        const b = j * 9;
        return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9})`;
      });
      await query(
        `INSERT INTO external_events (uid, calendar, color, title, location, start_date, end_date, start_time, end_time) VALUES ${rows.join(", ")}`,
        params,
      );
    }
    await setSyncStatus(`ok|${new Date().toISOString()}|${occurrences.length}|${names.join(", ")}`);
    return { ok: true, calendars: names, events: occurrences.length };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const friendly = /401|unauthori[sz]ed|Invalid credentials/i.test(msg)
      ? "Apple rejected the sign-in. Check ICLOUD_USERNAME (your Apple ID email) and ICLOUD_APP_PASSWORD (an app-specific password, not your normal one)."
      : `Couldn't reach iCloud: ${msg.slice(0, 200)}`;
    await setSyncStatus(`error|${new Date().toISOString()}|0|${friendly}`);
    return { ok: false, calendars: [], events: 0, error: friendly };
  }
}

async function setSyncStatus(value: string) {
  await query(
    `INSERT INTO settings (key, value) VALUES ('apple_sync', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [value],
  );
}

export type SyncStatus = { state: "never" | "ok" | "error"; at: string | null; events: number; detail: string };

export async function getSyncStatus(): Promise<SyncStatus> {
  const rows = await query<{ value: string }>(`SELECT value FROM settings WHERE key = 'apple_sync'`);
  if (!rows[0]) return { state: "never", at: null, events: 0, detail: "" };
  const [state, at, events, ...rest] = rows[0].value.split("|");
  return { state: state === "ok" ? "ok" : "error", at, events: Number(events) || 0, detail: rest.join("|") };
}

/** Sync if the last sync is older than `maxAgeMin`. Used when the dashboard loads. */
export async function syncIfStale(maxAgeMin = 30) {
  if (!appleCalendarConfigured()) return;
  const s = await getSyncStatus();
  const age = s.at ? (Date.now() - Date.parse(s.at)) / 60000 : Infinity;
  // After an error, wait longer before retrying so a bad password doesn't slow every page load.
  if (age > (s.state === "error" ? maxAgeMin * 4 : maxAgeMin)) await syncAppleCalendar();
}
