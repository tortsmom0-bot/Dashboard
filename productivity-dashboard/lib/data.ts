import "server-only";
import { query } from "./db";
import { addDays, lastNDays, todayISO } from "./dates";

export type Task = {
  id: number;
  title: string;
  priority: 1 | 2 | 3;
  due_date: string | null;
  done: boolean;
};
export type Habit = { id: number; name: string; days: string[]; streak: number };
export type Note = { id: number; body: string; pinned: boolean; updated_at: string };
export type FocusDay = { day: string; minutes: number };

export async function getTasks(): Promise<Task[]> {
  // Open tasks first (by priority, then due date), then tasks finished today.
  return query<Task>(
    `SELECT id, title, priority, to_char(due_date, 'YYYY-MM-DD') AS due_date, done
       FROM tasks
      WHERE NOT done OR (completed_at AT TIME ZONE $1)::date = $2::date
      ORDER BY done, priority, due_date NULLS LAST, created_at`,
    [process.env.APP_TIME_ZONE || "UTC", todayISO()],
  );
}

function streakFrom(days: Set<string>, today: string): number {
  // A streak survives if today isn't checked yet but yesterday was.
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export async function getHabits(): Promise<Habit[]> {
  const today = todayISO();
  const habits = await query<{ id: number; name: string }>(
    `SELECT id, name FROM habits WHERE NOT archived ORDER BY created_at`,
  );
  // Look back far enough to compute streaks up to a year.
  const checkins = await query<{ habit_id: number; day: string }>(
    `SELECT habit_id, to_char(day, 'YYYY-MM-DD') AS day
       FROM habit_checkins WHERE day > $1::date - 366`,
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

export async function getFocusByDay(n = 7): Promise<FocusDay[]> {
  const days = lastNDays(n);
  const rows = await query<{ day: string; minutes: string | number }>(
    `SELECT to_char(day, 'YYYY-MM-DD') AS day, SUM(minutes) AS minutes
       FROM focus_sessions WHERE day >= $1::date GROUP BY day`,
    [days[0]],
  );
  const map = new Map(rows.map((r) => [r.day, Number(r.minutes)]));
  return days.map((day) => ({ day, minutes: map.get(day) ?? 0 }));
}

export async function getNotes(): Promise<Note[]> {
  return query<Note>(
    `SELECT id, body, pinned, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS updated_at
       FROM notes ORDER BY pinned DESC, updated_at DESC LIMIT 50`,
  );
}
