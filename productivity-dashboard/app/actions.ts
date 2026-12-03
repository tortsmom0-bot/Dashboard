"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { todayISO } from "@/lib/dates";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const id = (fd: FormData) => {
  const n = Number(fd.get("id"));
  if (!Number.isInteger(n) || n <= 0) throw new Error("Invalid id");
  return n;
};
const done = () => revalidatePath("/");

// ---- Tasks ----
export async function addTask(fd: FormData) {
  const title = str(fd, "title").slice(0, 300);
  if (!title) return;
  const priority = [1, 2, 3].includes(Number(fd.get("priority"))) ? Number(fd.get("priority")) : 2;
  const due = /^\d{4}-\d{2}-\d{2}$/.test(str(fd, "due_date")) ? str(fd, "due_date") : null;
  await query(`INSERT INTO tasks (title, priority, due_date) VALUES ($1, $2, $3)`, [title, priority, due]);
  done();
}

export async function toggleTask(fd: FormData) {
  await query(
    `UPDATE tasks SET done = NOT done, completed_at = CASE WHEN done THEN NULL ELSE now() END WHERE id = $1`,
    [id(fd)],
  );
  done();
}

export async function deleteTask(fd: FormData) {
  await query(`DELETE FROM tasks WHERE id = $1`, [id(fd)]);
  done();
}

// ---- Habits ----
export async function addHabit(fd: FormData) {
  const name = str(fd, "name").slice(0, 100);
  if (!name) return;
  await query(`INSERT INTO habits (name) VALUES ($1)`, [name]);
  done();
}

export async function toggleHabitDay(fd: FormData) {
  const day = str(fd, "day");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > todayISO()) throw new Error("Invalid day");
  const habitId = id(fd);
  const removed = await query(`DELETE FROM habit_checkins WHERE habit_id = $1 AND day = $2 RETURNING habit_id`, [habitId, day]);
  if (removed.length === 0) {
    await query(`INSERT INTO habit_checkins (habit_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [habitId, day]);
  }
  done();
}

export async function archiveHabit(fd: FormData) {
  await query(`UPDATE habits SET archived = TRUE WHERE id = $1`, [id(fd)]);
  done();
}

// ---- Focus ----
export async function logFocusSession(minutes: number, label?: string) {
  const m = Math.round(minutes);
  if (!Number.isFinite(m) || m < 1 || m > 600) return;
  await query(`INSERT INTO focus_sessions (minutes, label, day) VALUES ($1, $2, $3)`, [
    m,
    label?.trim().slice(0, 200) || null,
    todayISO(),
  ]);
  done();
}

// ---- Notes ----
export async function addNote(fd: FormData) {
  const body = str(fd, "body").slice(0, 5000);
  if (!body) return;
  await query(`INSERT INTO notes (body) VALUES ($1)`, [body]);
  done();
}

export async function togglePinNote(fd: FormData) {
  await query(`UPDATE notes SET pinned = NOT pinned WHERE id = $1`, [id(fd)]);
  done();
}

export async function deleteNote(fd: FormData) {
  await query(`DELETE FROM notes WHERE id = $1`, [id(fd)]);
  done();
}
