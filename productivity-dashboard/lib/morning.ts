import "server-only";
import { createHmac } from "node:crypto";
import { query } from "./db";
import { getExternalEvents, getHabits, getPlan, getTasks, getThemes, getSettings } from "./data";
import { fmt, TIME_ZONE, todayISO, weekDays } from "./dates";

/** The private ntfy topic this dashboard publishes to. Derived from AUTH_SECRET unless NTFY_TOPIC is set. */
export function ntfyTopic(): string {
  if (process.env.NTFY_TOPIC) return process.env.NTFY_TOPIC;
  const secret = process.env.AUTH_SECRET || "dev-only-insecure-secret";
  return `planner-${createHmac("sha256", secret).update("ntfy-topic").digest("hex").slice(0, 20)}`;
}
export const ntfyServer = () => (process.env.NTFY_SERVER || "https://ntfy.sh").replace(/\/$/, "");

const to12h = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  if (h === 24) return "12:00 AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** The morning routine from Settings, or null if none is set. */
export function morningRoutine(settings: { morning_routine_label?: string; morning_routine_url?: string }) {
  const url = settings.morning_routine_url && /^https:\/\/\S+$/i.test(settings.morning_routine_url) ? settings.morning_routine_url : "";
  // Not saved yet: default to Pilates. Saved blank with no link: the routine is turned off.
  const label = (settings.morning_routine_label ?? "Morning Pilates").trim() || (url ? "Morning routine" : "");
  return label ? { label, url } : null;
}

export async function buildMorningMessage(day = todayISO()) {
  const monday = weekDays(day)[0];
  const [settings, themes, events, plan, tasks, habits] = await Promise.all([
    getSettings(), getThemes([monday]), getExternalEvents(day, day), getPlan(day), getTasks(), getHabits(),
  ]);
  const dashEvents = await query<{ title: string }>(`SELECT title FROM events WHERE day = $1::date ORDER BY id`, [day]);
  const lines: string[] = [];

  const routine = morningRoutine(settings);
  if (routine) {
    lines.push(`🧘 Start with ${routine.label}`);
    if (routine.url) lines.push(routine.url);
    lines.push("");
  }

  const theme = themes.get(monday);
  if (theme) {
    lines.push(`🌿 This week: ${theme.theme}`);
    if (theme.focus) lines.push(theme.focus);
    lines.push("");
  }

  const allDay = events.filter((e) => !e.start_time);
  const timed = events.filter((e) => e.start_time);
  if (events.length || dashEvents.length) {
    lines.push("📅 Today");
    for (const e of allDay) lines.push(`• All day: ${e.title}`);
    for (const e of timed) {
      const time = e.start_date < day ? "Continues" : to12h(e.start_time!);
      lines.push(`• ${time}  ${e.title}${e.location ? ` (${e.location})` : ""}`);
    }
    for (const e of dashEvents) lines.push(`• ${e.title}`);
    lines.push("");
  }

  if (plan.length) {
    lines.push("🕒 Plan");
    for (const p of plan.slice(0, 10)) lines.push(`• ${to12h(p.start_time)}  ${p.title}`);
    if (plan.length > 10) lines.push(`  +${plan.length - 10} more`);
    lines.push("");
  }

  const open = tasks.filter((t) => !t.done);
  const urgent = open.filter((t) => t.due_date && t.due_date <= day);
  if (open.length) {
    lines.push("✅ Tasks");
    for (const t of urgent.slice(0, 6)) lines.push(`• ${t.title} (${t.due_date! < day ? "overdue" : "due today"})`);
    const rest = open.length - Math.min(urgent.length, 6);
    if (rest > 0) lines.push(urgent.length ? `  +${rest} more open` : `• ${rest} open task${rest === 1 ? "" : "s"}`);
    lines.push("");
  }

  if (habits.length) {
    const names = Array.from(new Set(habits.map((h) => h.name)));
    lines.push(`🔁 Habits: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ` +${names.length - 8} more` : ""}`);
    const best = habits.reduce((m, h) => (h.streak > m.streak ? h : m), habits[0]);
    if (best.streak > 1) lines.push(`Keep your ${best.streak}-day ${best.name} streak going!`);
    lines.push("");
  }

  if (settings.motto) lines.push(settings.motto);
  if (lines.length <= 2) lines.unshift("Nothing scheduled today. A good day to plan.", "");

  return {
    title: `Good morning! ${fmt(day, { weekday: "long", month: "short", day: "numeric" })}`,
    body: lines.join("\n").trim().slice(0, 3900),
    routine,
  };
}

/** Milliseconds since epoch for HH:MM today in APP_TIME_ZONE. */
export function localTimeToday(hhmm: string, day = todayISO()): number {
  const [h, m] = hhmm.split(":").map(Number);
  const [y, mo, d] = day.split("-").map(Number);
  const offsetAt = (t: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: TIME_ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
      }).formatToParts(new Date(t)).map((x) => [x.type, x.value]),
    );
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
  };
  const guess = Date.UTC(y, mo - 1, d, h, m);
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t); // second pass settles DST edges
  return t;
}

export type SendResult = { ok: boolean; message: string };

/** Publish the morning summary. `test` sends immediately and ignores the once-a-day guard. */
export async function sendMorning({ test = false } = {}): Promise<SendResult> {
  const day = todayISO();
  if (!test) {
    const claimed = await query(
      `INSERT INTO settings (key, value) VALUES ('morning_sent', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value WHERE settings.value <> EXCLUDED.value
       RETURNING key`,
      [day],
    );
    if (claimed.length === 0) return { ok: true, message: "Already sent today." };
  }
  const settings = await query<{ value: string }>(`SELECT value FROM settings WHERE key = 'morning_time'`);
  const time = /^\d{2}:\d{2}$/.test(settings[0]?.value ?? "") ? settings[0].value : "07:00";
  const { title, body, routine } = await buildMorningMessage(day);

  const headers: Record<string, string> = {
    Title: title,
    Tags: "sunrise",
    Priority: "default",
  };
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) headers.Click = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  // A button on the notification that opens the routine video directly. Header values must stay ASCII.
  if (routine?.url && /^[\x20-\x7e]+$/.test(routine.url)) {
    const label = routine.label.replace(/[^\x20-\x7e]|[,;]/g, "").trim() || "routine";
    headers.Actions = `view, ${label}, ${routine.url}`;
  }
  let when = "now";
  if (!test) {
    const at = localTimeToday(time, day);
    if (at - Date.now() > 60_000) {
      headers.At = String(Math.floor(at / 1000));
      when = `at ${time}`;
    }
  }
  try {
    const res = await fetch(`${ntfyServer()}/${encodeURIComponent(ntfyTopic())}`, {
      method: "POST",
      // ntfy reads non-ASCII headers as RFC 2047; encode the title so emoji/accents survive.
      headers: /^[\x20-\x7e]*$/.test(title) ? headers : { ...headers, Title: `=?UTF-8?B?${Buffer.from(title).toString("base64")}?=` },
      body,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`ntfy answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return { ok: true, message: test ? "Test sent. Check your phone." : `Scheduled ${when}.` };
  } catch (e) {
    if (!test) await query(`UPDATE settings SET value = '' WHERE key = 'morning_sent'`);
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}
