"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { addDays, todayISO } from "@/lib/dates";

// ---------- form helpers ----------
const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);
const id = (fd: FormData, k = "id") => {
  const n = Number(fd.get(k));
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Invalid ${k}`);
  return n;
};
const optId = (fd: FormData, k: string) => {
  const n = Number(fd.get(k));
  return Number.isInteger(n) && n > 0 ? n : null;
};
const date = (fd: FormData, k: string, fallback: string | null = todayISO()) => {
  const v = str(fd, k);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback;
};
const time = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return /^\d{2}:\d{2}$/.test(v) ? v : null;
};
const refresh = () => {
  revalidatePath("/", "layout");
};

// ---------- Tasks ----------
export async function addTask(fd: FormData) {
  const title = str(fd, "title");
  if (!title) return;
  const list = ["work", "research"].includes(str(fd, "list")) ? str(fd, "list") : "work";
  const priority = [1, 2, 3].includes(Number(fd.get("priority"))) ? Number(fd.get("priority")) : 2;
  await query(`INSERT INTO tasks (title, list, priority, due_date) VALUES ($1, $2, $3, $4)`, [
    title, list, priority, date(fd, "due_date", null),
  ]);
  refresh();
}
export async function toggleTask(fd: FormData) {
  await query(
    `UPDATE tasks SET done = NOT done, completed_at = CASE WHEN done THEN NULL ELSE now() END WHERE id = $1`,
    [id(fd)],
  );
  refresh();
}
export async function deleteTask(fd: FormData) {
  await query(`DELETE FROM tasks WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Habits ----------
export async function addHabit(fd: FormData) {
  const name = str(fd, "name", 100);
  if (!name) return;
  await query(`INSERT INTO habits (name, area_id) VALUES ($1, $2)`, [name, optId(fd, "area_id")]);
  refresh();
}
export async function toggleHabitDay(fd: FormData) {
  const day = date(fd, "day", null);
  if (!day || day > todayISO()) throw new Error("Invalid day");
  const habitId = id(fd);
  const removed = await query(`DELETE FROM habit_checkins WHERE habit_id = $1 AND day = $2 RETURNING habit_id`, [habitId, day]);
  if (removed.length === 0) {
    await query(`INSERT INTO habit_checkins (habit_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [habitId, day]);
  }
  refresh();
}
export async function archiveHabit(fd: FormData) {
  await query(`UPDATE habits SET archived = TRUE WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Daily plan ----------
export async function addPlanItem(fd: FormData) {
  const title = str(fd, "title", 200);
  const start = time(fd, "start_time");
  if (!title || !start) return;
  await query(
    `INSERT INTO plan_items (day, start_time, end_time, title, area_id) VALUES ($1, $2, $3, $4, $5)`,
    [date(fd, "day"), start, time(fd, "end_time"), title, optId(fd, "area_id")],
  );
  refresh();
}
export async function togglePlanItem(fd: FormData) {
  await query(`UPDATE plan_items SET done = NOT done WHERE id = $1`, [id(fd)]);
  refresh();
}
export async function deletePlanItem(fd: FormData) {
  await query(`DELETE FROM plan_items WHERE id = $1`, [id(fd)]);
  refresh();
}
/** Copy the most recent day's plan that has items onto today (unchecked). */
/** Copy the most recent earlier plan (within 30 days) into the given day (default today). */
export async function copyPreviousPlan(fd?: FormData) {
  const target = fd ? date(fd, "day") ?? todayISO() : todayISO();
  if (target > addDays(todayISO(), 1)) return;
  const today = target;
  const prev = await query<{ day: string }>(
    `SELECT to_char(MAX(day), 'YYYY-MM-DD') AS day FROM plan_items WHERE day < $1::date AND day >= $2::date`,
    [today, addDays(today, -30)],
  );
  if (!prev[0]?.day) return;
  await query(
    `INSERT INTO plan_items (day, start_time, end_time, title, area_id)
     SELECT $1::date, start_time, end_time, title, area_id FROM plan_items WHERE day = $2::date`,
    [today, prev[0].day],
  );
  refresh();
}

// ---------- Calendar ----------
export async function addEvent(fd: FormData) {
  const title = str(fd, "title", 100);
  if (!title) return;
  await query(`INSERT INTO events (day, title, area_id) VALUES ($1, $2, $3)`, [date(fd, "day"), title, optId(fd, "area_id")]);
  refresh();
}
export async function deleteEvent(fd: FormData) {
  await query(`DELETE FROM events WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Goals ----------
export async function addGoal(fd: FormData) {
  const title = str(fd, "title", 200);
  if (!title) return;
  const horizon = ["short", "medium", "long"].includes(str(fd, "horizon")) ? str(fd, "horizon") : "short";
  await query(`INSERT INTO goals (title, horizon, area_id) VALUES ($1, $2, $3)`, [title, horizon, optId(fd, "area_id")]);
  refresh();
}
export async function toggleGoal(fd: FormData) {
  await query(
    `UPDATE goals SET done = NOT done, completed_at = CASE WHEN done THEN NULL ELSE now() END WHERE id = $1`,
    [id(fd)],
  );
  refresh();
}
export async function deleteGoal(fd: FormData) {
  await query(`DELETE FROM goals WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Meals ----------
export async function saveMeal(fd: FormData) {
  const cal = Number(str(fd, "calories"));
  // Blank fields keep whatever was saved before for that day.
  await query(
    `INSERT INTO meals (day, breakfast, lunch, dinner, calories) VALUES ($1, NULLIF($2, ''), NULLIF($3, ''), NULLIF($4, ''), $5)
     ON CONFLICT (day) DO UPDATE SET
       breakfast = COALESCE(EXCLUDED.breakfast, meals.breakfast),
       lunch     = COALESCE(EXCLUDED.lunch, meals.lunch),
       dinner    = COALESCE(EXCLUDED.dinner, meals.dinner),
       calories  = COALESCE(EXCLUDED.calories, meals.calories)`,
    [date(fd, "day"), str(fd, "breakfast", 100), str(fd, "lunch", 100), str(fd, "dinner", 100),
     Number.isFinite(cal) && cal > 0 && cal <= 20000 ? Math.round(cal) : null],
  );
  refresh();
}
export async function clearMeal(fd: FormData) {
  const day = date(fd, "day", null);
  if (day) await query(`DELETE FROM meals WHERE day = $1`, [day]);
  refresh();
}

// ---------- Finance ----------
export async function addTransaction(fd: FormData) {
  const amount = Number(str(fd, "amount").replace(/[$,]/g, ""));
  const category = str(fd, "category", 60);
  if (!(amount > 0) || amount > 1e9 || !category) return;
  const kind = str(fd, "kind") === "income" ? "income" : "expense";
  await query(
    `INSERT INTO transactions (day, kind, category, description, amount) VALUES ($1, $2, $3, NULLIF($4, ''), $5)`,
    [date(fd, "day"), kind, category, str(fd, "description", 200), amount.toFixed(2)],
  );
  refresh();
}
export async function deleteTransaction(fd: FormData) {
  await query(`DELETE FROM transactions WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Notes & resources ----------
export async function addNote(fd: FormData) {
  const body = str(fd, "body", 5000);
  if (!body) return;
  let url: string | null = str(fd, "url", 2000) || null;
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    if (url) new URL(url);
  } catch {
    url = null;
  }
  await query(`INSERT INTO notes (body, url) VALUES ($1, $2)`, [body, url]);
  refresh();
}
export async function togglePinNote(fd: FormData) {
  await query(`UPDATE notes SET pinned = NOT pinned WHERE id = $1`, [id(fd)]);
  refresh();
}
export async function deleteNote(fd: FormData) {
  await query(`DELETE FROM notes WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Focus ----------
export async function logFocusSession(minutes: number, label?: string) {
  const m = Math.round(minutes);
  if (!Number.isFinite(m) || m < 1 || m > 600) return;
  await query(`INSERT INTO focus_sessions (minutes, label, day) VALUES ($1, $2, $3)`, [
    m, label?.trim().slice(0, 200) || null, todayISO(),
  ]);
  refresh();
}

// ---------- Settings ----------
export async function saveSettings(fd: FormData) {
  for (const key of ["title", "subtitle", "quote", "motto", "banner"]) {
    let value = str(fd, key, key === "banner" ? 2000 : 200);
    if (key === "banner" && value && !/^https:\/\//i.test(value) && !/^\/api\/image\/banner\?v=\d+$/.test(value)) value = "";
    await query(
      `INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, value],
    );
  }
  refresh();
}

const HEX = /^#[0-9a-f]{6}$/i;
export async function addArea(fd: FormData) {
  const name = str(fd, "name", 60);
  if (!name) return;
  const color = HEX.test(str(fd, "color")) ? str(fd, "color") : "#7fa88b";
  await query(
    `INSERT INTO life_areas (name, color, icon, position) VALUES ($1, $2, $3, (SELECT COALESCE(MAX(position), 0) + 1 FROM life_areas))`,
    [name, color, str(fd, "icon", 30) || "sprout"],
  );
  refresh();
}
export async function updateArea(fd: FormData) {
  const name = str(fd, "name", 60);
  if (!name) return;
  const color = HEX.test(str(fd, "color")) ? str(fd, "color") : "#7fa88b";
  await query(`UPDATE life_areas SET name = $2, color = $3, icon = $4 WHERE id = $1`, [
    id(fd), name, color, str(fd, "icon", 30) || "sprout",
  ]);
  refresh();
}
export async function toggleArchiveArea(fd: FormData) {
  await query(`UPDATE life_areas SET archived = NOT archived WHERE id = $1`, [id(fd)]);
  refresh();
}

// ---------- Apple Calendar ----------
export async function syncCalendarNow(): Promise<string> {
  const { syncAppleCalendar } = await import("@/lib/applecal");
  const r = await syncAppleCalendar();
  refresh();
  if (r.ok) return `Synced ${r.events} event${r.events === 1 ? "" : "s"} from ${r.calendars.join(", ") || "no calendars"}.`;
  return r.error === "Not set up" ? "Apple Calendar isn't set up yet. See the steps below." : `Sync failed: ${r.error}`;
}

// ---------- Morning notification ----------
export async function saveMorningTime(fd: FormData) {
  const t = time(fd, "morning_time");
  if (!t) return;
  await query(
    `INSERT INTO settings (key, value) VALUES ('morning_time', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [t],
  );
  refresh();
}
/** The morning routine (e.g. a Pilates video) shown at the top of the morning message and on Today's Plan. */
export async function saveMorningRoutine(fd: FormData) {
  const label = str(fd, "morning_routine_label", 60);
  let url = str(fd, "morning_routine_url", 2000);
  if (url && !/^https:\/\/\S+$/i.test(url)) url = "";
  for (const [key, value] of [["morning_routine_label", label], ["morning_routine_url", url]]) {
    await query(
      `INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, value],
    );
  }
  refresh();
}
export async function sendTestNotification(): Promise<string> {
  const { sendMorning } = await import("@/lib/morning");
  const r = await sendMorning({ test: true });
  return r.ok ? r.message : `Couldn't send: ${r.message}`;
}

// ---------- Weekly theme ----------
export async function saveWeekTheme(fd: FormData) {
  const theme = str(fd, "theme", 80);
  const week = date(fd, "week_start", null);
  if (!theme || !week) return;
  await query(
    `INSERT INTO weekly_themes (week_start, theme, focus, area_id) VALUES ($1, $2, NULLIF($3, ''), $4)
     ON CONFLICT (week_start) DO UPDATE SET theme = EXCLUDED.theme, focus = EXCLUDED.focus, area_id = EXCLUDED.area_id`,
    [week, theme, str(fd, "focus", 200), optId(fd, "area_id")],
  );
  refresh();
}
export async function clearWeekTheme(fd: FormData) {
  const week = date(fd, "week_start", null);
  if (week) await query(`DELETE FROM weekly_themes WHERE week_start = $1`, [week]);
  refresh();
}

// ---------- Appearance ----------
export async function saveAppearance(fd: FormData) {
  const { PRESETS, PATTERNS, FONTS } = await import("@/lib/appearance");
  const theme = PRESETS.some((p) => p.key === str(fd, "theme")) ? str(fd, "theme") : "linen";
  const pattern = PATTERNS.some((p) => p.key === str(fd, "pattern")) ? str(fd, "pattern") : "none";
  const preset = PRESETS.find((p) => p.key === theme)!;
  // Only store custom colors when they differ from the chosen preset.
  const bg = HEX.test(str(fd, "bg_color")) && str(fd, "bg_color").toLowerCase() !== preset.bg ? str(fd, "bg_color") : "";
  const accent = HEX.test(str(fd, "accent_color")) && str(fd, "accent_color").toLowerCase() !== preset.accent ? str(fd, "accent_color") : "";
  const font = FONTS.some((f) => f.key === str(fd, "font")) ? str(fd, "font") : "classic";
  const dark = ["off", "on", "auto", "evening"].includes(str(fd, "dark_mode")) ? str(fd, "dark_mode") : "off";
  const fade = String(Math.min(90, Math.max(0, Math.round(Number(str(fd, "bg_fade")) || 0))));
  for (const [key, value] of [["theme", theme], ["pattern", pattern], ["bg_color", bg], ["accent_color", accent], ["font", font], ["bg_fade", fade], ["dark_mode", dark]]) {
    await query(
      `INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, value],
    );
  }
  refresh();
}

// ---------- Uploaded images ----------
const IMAGE_KEYS = { background: "bg_image", banner: "banner" } as const;

export async function uploadImage(fd: FormData): Promise<string> {
  const key = str(fd, "key") as keyof typeof IMAGE_KEYS;
  const file = fd.get("file");
  if (!(key in IMAGE_KEYS) || !(file instanceof Blob)) return "Something went wrong. Please try again.";
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size > 3.5 * 1024 * 1024) return "That image is too large. Please choose a smaller one.";
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  await query(
    `INSERT INTO images (key, mime, data, updated_at) VALUES ($1, $2, $3, now())
     ON CONFLICT (key) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = now()`,
    [key, file.type, data],
  );
  await query(
    `INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [IMAGE_KEYS[key], `/api/image/${key}?v=${Date.now()}`],
  );
  refresh();
  return "Uploaded.";
}

export async function removeImage(fd: FormData) {
  const key = str(fd, "key") as keyof typeof IMAGE_KEYS;
  if (!(key in IMAGE_KEYS)) return;
  await query(`DELETE FROM images WHERE key = $1`, [key]);
  await query(`UPDATE settings SET value = '' WHERE key = $1`, [IMAGE_KEYS[key]]);
  refresh();
}

// ---------- Daily check-in ----------
export async function setMood(fd: FormData) {
  const mood = Number(fd.get("mood"));
  if (![1, 2, 3, 4, 5].includes(mood)) return;
  const day = date(fd, "day");
  if (!day || day > todayISO()) return;
  // Tapping the selected mood again clears it.
  await query(
    `INSERT INTO daily_log (day, mood) VALUES ($1, $2)
     ON CONFLICT (day) DO UPDATE SET mood = CASE WHEN daily_log.mood = EXCLUDED.mood THEN NULL ELSE EXCLUDED.mood END`,
    [day, mood],
  );
  refresh();
}
export async function changeWater(fd: FormData) {
  const delta = Number(fd.get("delta")) === -1 ? -1 : 1;
  const day = date(fd, "day");
  if (!day || day > todayISO()) return;
  await query(
    `INSERT INTO daily_log (day, water) VALUES ($1, GREATEST(0, $2))
     ON CONFLICT (day) DO UPDATE SET water = LEAST(40, GREATEST(0, daily_log.water + $2))`,
    [day, delta],
  );
  refresh();
}
export async function saveWaterGoal(fd: FormData) {
  const n = Math.round(Number(fd.get("water_goal")));
  if (!(n >= 1 && n <= 30)) return;
  await query(
    `INSERT INTO settings (key, value) VALUES ('water_goal', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [String(n)],
  );
  refresh();
}

// ---------- Journal ----------
export async function saveJournal(fd: FormData) {
  const day = date(fd, "day");
  if (!day || day > todayISO()) return;
  const body = str(fd, "body", 20000);
  if (!body) {
    await query(`DELETE FROM journal WHERE day = $1`, [day]);
  } else {
    await query(
      `INSERT INTO journal (day, prompt, body, updated_at) VALUES ($1, $2, $3, now())
       ON CONFLICT (day) DO UPDATE SET body = EXCLUDED.body, prompt = EXCLUDED.prompt, updated_at = now()`,
      [day, str(fd, "prompt", 300) || "Journal", body],
    );
  }
  refresh();
}

// ---------- Budgets ----------
export async function saveBudget(fd: FormData) {
  const category = str(fd, "category", 60);
  const amount = Number(str(fd, "limit").replace(/[$,]/g, ""));
  if (!category || !(amount > 0) || amount > 1e9) return;
  // One budget per category, whatever the capitalisation.
  await query(`DELETE FROM budgets WHERE lower(category) = lower($1)`, [category]);
  await query(`INSERT INTO budgets (category, monthly_limit) VALUES ($1, $2)`, [category, amount.toFixed(2)]);
  refresh();
}
export async function deleteBudget(fd: FormData) {
  await query(`DELETE FROM budgets WHERE category = $1`, [str(fd, "category", 60)]);
  refresh();
}

// ---------- Meal prep + shopping ----------
const SLOTS = ["breakfast", "lunch", "dinner", "snack"];

export async function addMealPrep(fd: FormData) {
  const meal = str(fd, "meal", 100);
  const slot = SLOTS.includes(str(fd, "slot")) ? str(fd, "slot") : "dinner";
  if (!meal) return;
  const ingredients = str(fd, "ingredients", 1000);
  await query(`INSERT INTO meal_prep (day, slot, meal, ingredients) VALUES ($1, $2, $3, NULLIF($4, ''))`, [
    date(fd, "day"), slot, meal, ingredients,
  ]);
  if (fd.get("to_shopping") === "on" && ingredients) await pushIngredients(ingredients, meal);
  refresh();
}
export async function deleteMealPrep(fd: FormData) {
  await query(`DELETE FROM meal_prep WHERE id = $1`, [id(fd)]);
  refresh();
}
/** Mark a planned meal as eaten and write it into Food & Nutrition for that day. */
export async function eatMealPrep(fd: FormData) {
  const rows = await query<{ day: string; slot: string; meal: string; eaten: boolean }>(
    `UPDATE meal_prep SET eaten = NOT eaten WHERE id = $1 RETURNING to_char(day, 'YYYY-MM-DD') AS day, slot, meal, eaten`,
    [id(fd)],
  );
  const r = rows[0];
  if (r?.eaten && ["breakfast", "lunch", "dinner"].includes(r.slot)) {
    await query(
      `INSERT INTO meals (day, ${r.slot}) VALUES ($1, $2) ON CONFLICT (day) DO UPDATE SET ${r.slot} = EXCLUDED.${r.slot}`,
      [r.day, r.meal],
    );
  }
  refresh();
}
async function pushIngredients(text: string, source: string | null) {
  const items = text.split(/[\n,;]+/).map((x) => x.trim().slice(0, 100)).filter(Boolean).slice(0, 50);
  for (const name of items) {
    // Skip items already on the list and not yet bought.
    await query(
      `INSERT INTO shopping_items (name, source) SELECT $1, $2
        WHERE NOT EXISTS (SELECT 1 FROM shopping_items WHERE NOT done AND lower(name) = lower($1))`,
      [name, source],
    );
  }
}
export async function mealToShopping(fd: FormData) {
  const rows = await query<{ meal: string; ingredients: string | null }>(`SELECT meal, ingredients FROM meal_prep WHERE id = $1`, [id(fd)]);
  if (rows[0]?.ingredients) await pushIngredients(rows[0].ingredients, rows[0].meal);
  refresh();
}
export async function addShoppingItem(fd: FormData) {
  const text = str(fd, "name", 1000);
  if (text) await pushIngredients(text, null);
  refresh();
}
export async function toggleShoppingItem(fd: FormData) {
  await query(`UPDATE shopping_items SET done = NOT done WHERE id = $1`, [id(fd)]);
  refresh();
}
export async function deleteShoppingItem(fd: FormData) {
  await query(`DELETE FROM shopping_items WHERE id = $1`, [id(fd)]);
  refresh();
}
export async function clearBoughtItems() {
  await query(`DELETE FROM shopping_items WHERE done`);
  refresh();
}

// ---------- Weekly review notification ----------
export async function saveReviewSettings(fd: FormData) {
  const enabled = fd.get("review_enabled") === "on" ? "on" : "off";
  const t = time(fd, "review_time") ?? "18:00";
  for (const [k, v] of [["review_enabled", enabled], ["review_time", t]]) {
    await query(`INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [k, v]);
  }
  refresh();
}
export async function sendTestReview(): Promise<string> {
  const { sendWeeklyReview } = await import("@/lib/review");
  const r = await sendWeeklyReview({ test: true });
  return r.ok ? r.message : `Couldn't send: ${r.message}`;
}

// ---------- Paychecks ----------
const dollars = (fd: FormData, k: string) => {
  const n = Number(str(fd, k).replace(/[$,]/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= 1e9 ? n : null;
};
const setSetting = (key: string, value: string) =>
  query(`INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [key, value]);

export async function savePaySchedule(fd: FormData) {
  const amount = dollars(fd, "amount");
  const anchor = date(fd, "anchor", null);
  if (!amount || !anchor) return;
  const every = str(fd, "every") === "weekly" ? "weekly" : "biweekly";
  await setSetting("pay_amount", amount.toFixed(2));
  await setSetting("pay_anchor", anchor);
  await setSetting("pay_every", every);
  refresh();
}

/** Set a one-off amount for a single payday; an empty amount goes back to the usual one. */
export async function savePaycheckAmount(fd: FormData) {
  const day = date(fd, "day", null);
  if (!day) return;
  const amount = str(fd, "amount") === "" ? null : dollars(fd, "amount");
  await query(`DELETE FROM paycheck_overrides WHERE day = $1::date`, [day]);
  if (amount !== null) await query(`INSERT INTO paycheck_overrides (day, amount) VALUES ($1::date, $2)`, [day, amount.toFixed(2)]);
  refresh();
}

// ---------- Debts ----------
export async function addDebt(fd: FormData) {
  const name = str(fd, "name", 60);
  const balance = dollars(fd, "balance");
  if (!name || balance === null) return;
  const min = str(fd, "min_payment") === "" ? null : dollars(fd, "min_payment");
  await query(`INSERT INTO debts (name, balance, starting_balance, min_payment) VALUES ($1, $2, $2, $3)`,
    [name, balance.toFixed(2), min === null ? null : min.toFixed(2)]);
  refresh();
}
/** Record a new balance. A balance above the starting one raises the start, so progress never goes negative. */
export async function updateDebtBalance(fd: FormData) {
  const balance = dollars(fd, "balance");
  if (balance === null) return;
  await query(`UPDATE debts SET balance = $2, starting_balance = GREATEST(starting_balance, $2), updated_at = now() WHERE id = $1`,
    [id(fd), balance.toFixed(2)]);
  refresh();
}
export async function deleteDebt(fd: FormData) {
  await query(`DELETE FROM debts WHERE id = $1`, [id(fd)]);
  refresh();
}
