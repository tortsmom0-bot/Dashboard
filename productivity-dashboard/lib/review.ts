import "server-only";
import { query } from "./db";
import { addDays, fmt, TIME_ZONE, todayISO, weekDays } from "./dates";
import { getAreas, getAreaActivity, getDailyLogs, getSetting, getThemes } from "./data";
import { MOODS } from "./prompts";
import { localTimeToday, ntfyServer, ntfyTopic } from "./morning";

export async function getWeekReview(monday: string) {
  const today = todayISO();
  const days = weekDays(monday);
  const sunday = days[6];
  const lastDay = sunday < today ? sunday : today;
  const elapsed = days.filter((d) => d <= lastDay).length;
  const params = [monday, sunday];

  const [themes, habits, tasks, plan, goals, money, focus, logs, waterGoal, journal, areas, activity] = await Promise.all([
    getThemes([monday]),
    query<{ name: string; n: string }>(
      `SELECT h.name, COUNT(c.day) AS n FROM habits h
         LEFT JOIN habit_checkins c ON c.habit_id = h.id AND c.day BETWEEN $1::date AND $2::date
        WHERE NOT h.archived GROUP BY h.id, h.name ORDER BY h.created_at`, params),
    query<{ title: string }>(
      `SELECT title FROM tasks WHERE done AND (completed_at AT TIME ZONE $3)::date BETWEEN $1::date AND $2::date ORDER BY completed_at`,
      [...params, TIME_ZONE]),
    query<{ done: string; total: string }>(
      `SELECT COUNT(*) FILTER (WHERE done) AS done, COUNT(*) AS total FROM plan_items WHERE day BETWEEN $1::date AND $2::date`, params),
    query<{ title: string }>(
      `SELECT title FROM goals WHERE done AND (completed_at AT TIME ZONE $3)::date BETWEEN $1::date AND $2::date`, [...params, TIME_ZONE]),
    query<{ kind: string; category: string; total: string }>(
      `SELECT kind, category, SUM(amount) AS total FROM transactions WHERE day BETWEEN $1::date AND $2::date GROUP BY kind, category ORDER BY SUM(amount) DESC`, params),
    query<{ day: string; minutes: string }>(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, SUM(minutes) AS minutes FROM focus_sessions WHERE day BETWEEN $1::date AND $2::date GROUP BY day`, params),
    getDailyLogs(days),
    getSetting("water_goal", "8"),
    query<{ n: string }>(`SELECT COUNT(*) AS n FROM journal WHERE day BETWEEN $1::date AND $2::date`, params),
    getAreas(),
    getAreaActivity(monday, sunday),
  ]);

  const income = money.filter((m) => m.kind === "income").reduce((s, m) => s + Number(m.total), 0);
  const expense = money.filter((m) => m.kind === "expense").reduce((s, m) => s + Number(m.total), 0);
  const moods = logs.filter((l) => l.mood).map((l) => l.mood!);
  const waters = logs.filter((l) => l.day <= lastDay).map((l) => l.water);
  const habitRows = habits.map((h) => ({ name: h.name, done: Number(h.n) }));
  const habitDone = habitRows.reduce((s, h) => s + h.done, 0);
  const habitPossible = habitRows.length * elapsed;

  return {
    monday, sunday, elapsed, finished: sunday < today,
    theme: themes.get(monday) ?? null,
    habits: habitRows,
    habitRate: habitPossible ? Math.round((habitDone / habitPossible) * 100) : null,
    tasksDone: tasks.map((t) => t.title),
    plan: { done: Number(plan[0]?.done ?? 0), total: Number(plan[0]?.total ?? 0) },
    goalsDone: goals.map((g) => g.title),
    income, expense,
    topSpending: money.filter((m) => m.kind === "expense").slice(0, 5).map((m) => ({ category: m.category, total: Number(m.total) })),
    focusByDay: days.map((d) => ({ day: d, minutes: Number(focus.find((f) => f.day === d)?.minutes ?? 0) })),
    moods: logs.map((l) => ({ day: l.day, mood: l.mood })),
    moodAvg: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
    waterAvg: waters.length ? waters.reduce((a, b) => a + b, 0) / waters.length : null,
    waterGoal: Number(waterGoal) || 8,
    journalCount: Number(journal[0]?.n ?? 0),
    areas: areas.map((a) => ({ ...a, days: days.filter((d) => activity.get(a.id)?.has(d)).length })),
  };
}

export type WeekReview = Awaited<ReturnType<typeof getWeekReview>>;

export const moodLabel = (avg: number) => MOODS[Math.min(4, Math.max(0, Math.round(avg) - 1))];
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function reviewText(r: WeekReview): string {
  const lines: string[] = [];
  if (r.theme) lines.push(`🌿 Theme: ${r.theme.theme}`);
  lines.push(`✅ ${r.tasksDone.length} task${r.tasksDone.length === 1 ? "" : "s"} done${r.plan.total ? ` · ${r.plan.done}/${r.plan.total} plan blocks` : ""}`);
  if (r.goalsDone.length) lines.push(`🎯 Goals reached: ${r.goalsDone.join(", ")}`);
  if (r.habitRate !== null) {
    const top = [...r.habits].sort((a, b) => b.done - a.done).slice(0, 3).map((h) => `${h.name} ${h.done}/${r.elapsed}`);
    lines.push(`🔁 Habits: ${r.habitRate}%${top.length ? ` (${top.join(", ")})` : ""}`);
  }
  if (r.income || r.expense) lines.push(`💸 Spent ${money(r.expense)}${r.income ? ` · earned ${money(r.income)}` : ""}`);
  const focus = r.focusByDay.reduce((s, d) => s + d.minutes, 0);
  if (focus) lines.push(`⏱ Focus: ${Math.round(focus / 6) / 10} h`);
  if (r.moodAvg !== null) { const m = moodLabel(r.moodAvg); lines.push(`${m.emoji} Mood: mostly ${m.label.toLowerCase()}`); }
  if (r.waterAvg !== null && r.waterAvg > 0) lines.push(`💧 Water: ${Math.round(r.waterAvg * 10) / 10} glasses a day (goal ${r.waterGoal})`);
  if (r.journalCount) lines.push(`📓 ${r.journalCount} journal entr${r.journalCount === 1 ? "y" : "ies"}`);
  lines.push("", "Take a minute to plan next week's theme. 🌱");
  return lines.join("\n");
}

/** Sends the review of the current week (run on Sundays by the daily job). */
export async function sendWeeklyReview({ test = false } = {}): Promise<{ ok: boolean; message: string }> {
  const today = todayISO();
  const monday = weekDays(today)[0];
  if (!test) {
    if ((await getSetting("review_enabled", "on")) !== "on") return { ok: true, message: "Off." };
    const claimed = await query(
      `INSERT INTO settings (key, value) VALUES ('review_sent', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value WHERE settings.value <> EXCLUDED.value RETURNING key`,
      [monday],
    );
    if (claimed.length === 0) return { ok: true, message: "Already sent this week." };
  }
  const r = await getWeekReview(monday);
  const headers: Record<string, string> = {
    Title: `Your week in review: ${fmt(monday, { month: "short", day: "numeric" })} to ${fmt(addDays(monday, 6), { month: "short", day: "numeric" })}`,
    Tags: "bar_chart",
  };
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) headers.Click = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/review`;
  if (!test) {
    const at = localTimeToday(await getSetting("review_time", "18:00"), today);
    if (at - Date.now() > 60_000) headers.At = String(Math.floor(at / 1000));
  }
  try {
    const res = await fetch(`${ntfyServer()}/${encodeURIComponent(ntfyTopic())}`, {
      method: "POST", headers, body: reviewText(r), cache: "no-store",
    });
    if (!res.ok) throw new Error(`ntfy answered ${res.status}`);
    return { ok: true, message: test ? "Weekly review sent. Check your phone." : "Scheduled." };
  } catch (e) {
    if (!test) await query(`UPDATE settings SET value = '' WHERE key = 'review_sent'`);
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

/** Sunday in APP_TIME_ZONE? */
export const isSunday = (day = todayISO()) => new Date(`${day}T00:00:00Z`).getUTCDay() === 0;
