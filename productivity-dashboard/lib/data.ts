import "server-only";
import { query } from "./db";
import { addDays, addMonths, lastNDays, monthStart, todayISO, weekDays, TIME_ZONE } from "./dates";

export type Area = { id: number; name: string; color: string; icon: string };
export type Task = { id: number; title: string; list: string; priority: 1 | 2 | 3; due_date: string | null; done: boolean };
export type Habit = { id: number; name: string; area_id: number | null; days: string[]; streak: number };
export type PlanItem = { id: number; start_time: string; end_time: string | null; title: string; area_id: number | null; done: boolean };
export type CalEvent = { id: number; day: string; title: string; area_id: number | null };
export type Goal = { id: number; title: string; horizon: "short" | "medium" | "long"; area_id: number | null; done: boolean };
export type Meal = { day: string; breakfast: string | null; lunch: string | null; dinner: string | null; calories: number | null };
export type Txn = { id: number; day: string; kind: "income" | "expense"; category: string; description: string | null; amount: number };
export type Note = { id: number; body: string; url: string | null; pinned: boolean; updated_at: string };
export type FocusDay = { day: string; minutes: number };
export type Settings = { title: string; subtitle: string; quote: string; motto: string; banner: string; morning_routine_label?: string; morning_routine_url?: string };

const D = (col: string) => `to_char(${col}, 'YYYY-MM-DD') AS ${col.split(".").pop()}`;

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: string; value: string }>(`SELECT key, value FROM settings`);
  const s: Record<string, string> = { title: "Life Planner & Tracker", subtitle: "", quote: "", motto: "", banner: "" };
  for (const r of rows) s[r.key] = r.value;
  return s as Settings;
}

export async function getAreas(includeArchived = false): Promise<(Area & { archived: boolean })[]> {
  return query(
    `SELECT id, name, color, icon, archived FROM life_areas ${includeArchived ? "" : "WHERE NOT archived"} ORDER BY position, id`,
  );
}

/** Which (area, day) pairs had activity: a habit checked or a plan block done. */
export async function getAreaActivity(from: string, to: string): Promise<Map<number, Set<string>>> {
  const rows = await query<{ area_id: number; day: string }>(
    `SELECT DISTINCT area_id, to_char(day, 'YYYY-MM-DD') AS day FROM (
        SELECT h.area_id, c.day FROM habit_checkins c JOIN habits h ON h.id = c.habit_id
         WHERE h.area_id IS NOT NULL AND c.day BETWEEN $1::date AND $2::date
        UNION
        SELECT area_id, day FROM plan_items
         WHERE done AND area_id IS NOT NULL AND day BETWEEN $1::date AND $2::date
      ) a`,
    [from, to],
  );
  const map = new Map<number, Set<string>>();
  for (const r of rows) {
    if (!map.has(r.area_id)) map.set(r.area_id, new Set());
    map.get(r.area_id)!.add(r.day);
  }
  return map;
}

export async function getTasks(): Promise<Task[]> {
  return query<Task>(
    `SELECT id, title, list, priority, ${D("due_date")}, done FROM tasks
      WHERE NOT done OR (completed_at AT TIME ZONE $1)::date = $2::date
      ORDER BY done, priority, due_date NULLS LAST, created_at`,
    [TIME_ZONE, todayISO()],
  );
}

function streakFrom(days: Set<string>, today: string): number {
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) { n++; cursor = addDays(cursor, -1); }
  return n;
}

export async function getHabits(): Promise<Habit[]> {
  const today = todayISO();
  const habits = await query<{ id: number; name: string; area_id: number | null }>(
    `SELECT id, name, area_id FROM habits WHERE NOT archived ORDER BY created_at`,
  );
  const checkins = await query<{ habit_id: number; day: string }>(
    `SELECT habit_id, ${D("day")} FROM habit_checkins WHERE day > $1::date - 366`,
    [today],
  );
  const byHabit = new Map<number, Set<string>>();
  for (const c of checkins) {
    if (!byHabit.has(c.habit_id)) byHabit.set(c.habit_id, new Set());
    byHabit.get(c.habit_id)!.add(c.day);
  }
  return habits.map((h) => {
    const days = byHabit.get(h.id) ?? new Set<string>();
    return { ...h, days: Array.from(days), streak: streakFrom(days, today) };
  });
}

export async function getPlan(day = todayISO()): Promise<PlanItem[]> {
  return query<PlanItem>(
    `SELECT id, to_char(start_time, 'HH24:MI') AS start_time, to_char(end_time, 'HH24:MI') AS end_time,
            title, area_id, done
       FROM plan_items WHERE day = $1::date ORDER BY start_time, id`,
    [day],
  );
}

export async function getEvents(from: string, to: string): Promise<CalEvent[]> {
  return query<CalEvent>(
    `SELECT id, ${D("day")}, title, area_id FROM events WHERE day BETWEEN $1::date AND $2::date ORDER BY day, id`,
    [from, to],
  );
}

export async function getGoals(): Promise<Goal[]> {
  return query<Goal>(`SELECT id, title, horizon, area_id, done FROM goals ORDER BY done, created_at`);
}

export async function getMeals(days = weekDays()): Promise<Meal[]> {
  const rows = await query<Meal>(
    `SELECT ${D("day")}, breakfast, lunch, dinner, calories FROM meals WHERE day BETWEEN $1::date AND $2::date`,
    [days[0], days[6]],
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  return days.map((day) => map.get(day) ?? { day, breakfast: null, lunch: null, dinner: null, calories: null });
}

export async function getFinance() {
  const today = todayISO();
  const thisMonth = monthStart(today);
  const lastMonth = `${addMonths(thisMonth.slice(0, 7), -1)}-01`;
  const totals = await query<{ month: string; kind: string; total: string }>(
    `SELECT to_char(date_trunc('month', day), 'YYYY-MM-DD') AS month, kind, SUM(amount) AS total
       FROM transactions WHERE day >= $1::date GROUP BY 1, 2`,
    [lastMonth],
  );
  const t = (m: string, k: string) => Number(totals.find((r) => r.month === m && r.kind === k)?.total ?? 0);
  const recent = await query<Txn & { amount: string }>(
    `SELECT id, ${D("day")}, kind, category, description, amount FROM transactions ORDER BY day DESC, id DESC LIMIT 6`,
  );
  const cur = { income: t(thisMonth, "income"), expense: t(thisMonth, "expense") };
  const prev = { income: t(lastMonth, "income"), expense: t(lastMonth, "expense") };
  return {
    income: cur.income,
    expense: cur.expense,
    savings: cur.income - cur.expense,
    prevIncome: prev.income,
    prevExpense: prev.expense,
    prevSavings: prev.income - prev.expense,
    recent: recent.map((r) => ({ ...r, amount: Number(r.amount) })) as Txn[],
  };
}

export async function getNotes(): Promise<Note[]> {
  return query<Note>(
    `SELECT id, body, url, pinned, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS updated_at
       FROM notes ORDER BY pinned DESC, updated_at DESC LIMIT 50`,
  );
}

export async function getFocusByDay(n = 7): Promise<FocusDay[]> {
  const days = lastNDays(n);
  const rows = await query<{ day: string; minutes: string | number }>(
    `SELECT ${D("day")}, SUM(minutes) AS minutes FROM focus_sessions WHERE day >= $1::date GROUP BY day`,
    [days[0]],
  );
  const map = new Map(rows.map((r) => [r.day, Number(r.minutes)]));
  return days.map((day) => ({ day, minutes: map.get(day) ?? 0 }));
}

export type ExternalEvent = {
  id: number; calendar: string; color: string; title: string; location: string | null;
  start_date: string; end_date: string; start_time: string | null; end_time: string | null;
};

export async function getExternalEvents(from: string, to: string): Promise<ExternalEvent[]> {
  return query<ExternalEvent>(
    `SELECT id, calendar, color, title, location, ${D("start_date")}, ${D("end_date")}, start_time, end_time
       FROM external_events WHERE end_date >= $1::date AND start_date <= $2::date
      ORDER BY start_date, start_time NULLS FIRST, title`,
    [from, to],
  );
}

export type WeekTheme = { week_start: string; theme: string; focus: string | null; area_id: number | null };

export async function getThemes(mondays: string[]): Promise<Map<string, WeekTheme>> {
  const rows = await query<WeekTheme>(
    `SELECT ${D("week_start")}, theme, focus, area_id FROM weekly_themes WHERE week_start = ANY($1::date[])`,
    [mondays],
  );
  return new Map(rows.map((r) => [r.week_start, r]));
}

// ---------- Check-in, journal, budgets, meal prep, shopping ----------
export type DayLog = { day: string; mood: number | null; water: number };

export async function getDailyLogs(days: string[]): Promise<DayLog[]> {
  const rows = await query<DayLog>(
    `SELECT ${D("day")}, mood, water FROM daily_log WHERE day BETWEEN $1::date AND $2::date`,
    [days[0], days[days.length - 1]],
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  return days.map((day) => map.get(day) ?? { day, mood: null, water: 0 });
}

export async function getSetting(key: string, fallback: string): Promise<string> {
  const rows = await query<{ value: string }>(`SELECT value FROM settings WHERE key = $1`, [key]);
  return rows[0]?.value || fallback;
}

export type JournalEntry = { day: string; prompt: string; body: string };

export async function getJournal(limit = 6, search = ""): Promise<JournalEntry[]> {
  return search
    ? query<JournalEntry>(
        `SELECT ${D("day")}, prompt, body FROM journal WHERE body ILIKE $2 OR prompt ILIKE $2 ORDER BY day DESC LIMIT $1`,
        [limit, `%${search.replace(/[%_\\]/g, (c) => `\\${c}`)}%`],
      )
    : query<JournalEntry>(`SELECT ${D("day")}, prompt, body FROM journal ORDER BY day DESC LIMIT $1`, [limit]);
}

export type Budget = { category: string; limit: number; spent: number };

export async function getBudgets(month = todayISO().slice(0, 7)): Promise<Budget[]> {
  const rows = await query<{ category: string; monthly_limit: string; spent: string }>(
    `SELECT b.category, b.monthly_limit,
            COALESCE((SELECT SUM(t.amount) FROM transactions t
                       WHERE t.kind = 'expense' AND lower(t.category) = lower(b.category)
                         AND t.day >= $1::date AND t.day < ($1::date + interval '1 month')), 0) AS spent
       FROM budgets b ORDER BY b.category`,
    [`${month}-01`],
  );
  return rows.map((r) => ({ category: r.category, limit: Number(r.monthly_limit), spent: Number(r.spent) }));
}

export type MealPrep = { id: number; day: string; slot: "breakfast" | "lunch" | "dinner" | "snack"; meal: string; ingredients: string | null; eaten: boolean };

export async function getMealPrep(from: string, to: string): Promise<MealPrep[]> {
  return query<MealPrep>(
    `SELECT id, ${D("day")}, slot, meal, ingredients, eaten FROM meal_prep
      WHERE day BETWEEN $1::date AND $2::date
      ORDER BY day, array_position(ARRAY['breakfast','lunch','dinner','snack'], slot), id`,
    [from, to],
  );
}

export type ShoppingItem = { id: number; name: string; source: string | null; done: boolean };

export async function getShopping(): Promise<ShoppingItem[]> {
  return query<ShoppingItem>(`SELECT id, name, source, done FROM shopping_items ORDER BY done, created_at, id`);
}

// ---------- Paychecks ----------
export type Paycheck = { day: string; amount: number; edited: boolean };
export type PaySchedule = { amount: number | null; anchor: string | null; every: "weekly" | "biweekly"; upcoming: Paycheck[] };

/** The next `count` paydays from today, from the saved schedule plus any one-off amounts. */
export async function getPaychecks(count = 4, today = todayISO()): Promise<PaySchedule> {
  const rows = await query<{ key: string; value: string }>(
    `SELECT key, value FROM settings WHERE key IN ('pay_amount', 'pay_anchor', 'pay_every')`,
  );
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const amount = Number(s.pay_amount) > 0 ? Number(s.pay_amount) : null;
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(s.pay_anchor ?? "") ? s.pay_anchor : null;
  const every = s.pay_every === "weekly" ? "weekly" : "biweekly";
  if (amount === null || anchor === null) return { amount, anchor, every, upcoming: [] };

  const step = every === "weekly" ? 7 : 14;
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${anchor}T00:00:00Z`)) / 86_400_000);
  // First payday on or after today, stepping from the anchor in either direction.
  const first = addDays(anchor, Math.max(0, Math.ceil(days / step)) * step);
  const dates = Array.from({ length: count }, (_, i) => addDays(first, i * step));

  const overrides = await query<{ day: string; amount: string }>(
    `SELECT ${D("day")}, amount FROM paycheck_overrides WHERE day = ANY($1::date[])`,
    [dates],
  );
  const map = new Map(overrides.map((o) => [o.day, Number(o.amount)]));
  return {
    amount, anchor, every,
    upcoming: dates.map((day) => ({ day, amount: map.get(day) ?? amount, edited: map.has(day) })),
  };
}

// ---------- Debts ----------
export type Debt = { id: number; name: string; balance: number; start: number; minPayment: number | null };

export async function getDebts(): Promise<Debt[]> {
  const rows = await query<{ id: number; name: string; balance: string; starting_balance: string; min_payment: string | null }>(
    `SELECT id, name, balance, starting_balance, min_payment FROM debts ORDER BY balance DESC, name`,
  );
  return rows.map((r) => ({
    id: r.id, name: r.name, balance: Number(r.balance), start: Number(r.starting_balance),
    minPayment: r.min_payment === null ? null : Number(r.min_payment),
  }));
}
