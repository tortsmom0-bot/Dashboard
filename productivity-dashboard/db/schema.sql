-- Idempotent schema: safe to run on every deploy (Vercel runs it before each build).

-- ---------- Life areas ----------
CREATE TABLE IF NOT EXISTS life_areas (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  color      TEXT NOT NULL DEFAULT '#7fa88b',
  icon       TEXT NOT NULL DEFAULT 'sprout',
  position   INTEGER NOT NULL DEFAULT 0,
  archived   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO life_areas (name, color, icon, position)
SELECT * FROM (VALUES
  ('Health & Fitness',     '#7fa88b', 'dumbbell',  1),
  ('Finance',              '#e3b75a', 'coins',     2),
  ('Work',                 '#7d9ee8', 'laptop',    3),
  ('Business',             '#a88bdc', 'briefcase', 4),
  ('Food & Nutrition',     '#ee8a7e', 'utensils',  5),
  ('Reading',              '#5fb9c0', 'book-open', 6),
  ('Knowledge & Research', '#9a7fe0', 'lightbulb', 7)
) AS seed(name, color, icon, position)
WHERE NOT EXISTS (SELECT 1 FROM life_areas);

-- ---------- Tasks (Work & Business card) ----------
CREATE TABLE IF NOT EXISTS tasks (
  id           SERIAL PRIMARY KEY,
  title        TEXT NOT NULL,
  priority     SMALLINT NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
  due_date     DATE,
  done         BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS list TEXT NOT NULL DEFAULT 'work';
CREATE INDEX IF NOT EXISTS tasks_done_idx ON tasks (done, due_date);

-- ---------- Habits ----------
CREATE TABLE IF NOT EXISTS habits (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  archived   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE habits ADD COLUMN IF NOT EXISTS area_id INTEGER REFERENCES life_areas(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS habit_checkins (
  habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  day      DATE NOT NULL,
  PRIMARY KEY (habit_id, day)
);

-- ---------- Daily plan (time blocks) ----------
CREATE TABLE IF NOT EXISTS plan_items (
  id         SERIAL PRIMARY KEY,
  day        DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time   TIME,
  title      TEXT NOT NULL,
  area_id    INTEGER REFERENCES life_areas(id) ON DELETE SET NULL,
  done       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plan_items_day_idx ON plan_items (day, start_time);

-- ---------- Calendar ----------
CREATE TABLE IF NOT EXISTS events (
  id         SERIAL PRIMARY KEY,
  day        DATE NOT NULL,
  title      TEXT NOT NULL,
  area_id    INTEGER REFERENCES life_areas(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_day_idx ON events (day);

-- ---------- Goals ----------
CREATE TABLE IF NOT EXISTS goals (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  horizon    TEXT NOT NULL DEFAULT 'short' CHECK (horizon IN ('short', 'medium', 'long')),
  area_id    INTEGER REFERENCES life_areas(id) ON DELETE SET NULL,
  done       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Food & nutrition (one row per day) ----------
CREATE TABLE IF NOT EXISTS meals (
  day       DATE PRIMARY KEY,
  breakfast TEXT,
  lunch     TEXT,
  dinner    TEXT,
  calories  INTEGER CHECK (calories IS NULL OR calories BETWEEN 0 AND 20000)
);

-- ---------- Finance ----------
CREATE TABLE IF NOT EXISTS transactions (
  id          SERIAL PRIMARY KEY,
  day         DATE NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
  category    TEXT NOT NULL,
  description TEXT,
  amount      NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transactions_day_idx ON transactions (day);

-- ---------- Focus sessions (Focus page) ----------
CREATE TABLE IF NOT EXISTS focus_sessions (
  id         SERIAL PRIMARY KEY,
  minutes    INTEGER NOT NULL CHECK (minutes > 0 AND minutes <= 600),
  label      TEXT,
  day        DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS focus_sessions_day_idx ON focus_sessions (day);

-- ---------- Notes & resources ----------
CREATE TABLE IF NOT EXISTS notes (
  id         SERIAL PRIMARY KEY,
  body       TEXT NOT NULL,
  pinned     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE notes ADD COLUMN IF NOT EXISTS url TEXT;

-- ---------- Page settings ----------
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO settings (key, value) VALUES
  ('title',    'Life Planner & Tracker'),
  ('subtitle', 'Plan your days. Track your progress. Build the life you want.'),
  ('quote',    'Discipline today, freedom tomorrow.'),
  ('motto',    'Small steps every day lead to big results.'),
  ('banner',   '')
ON CONFLICT (key) DO NOTHING;

-- ---------- Apple Calendar (read-only copy, one row per occurrence) ----------
CREATE TABLE IF NOT EXISTS external_events (
  id         SERIAL PRIMARY KEY,
  uid        TEXT NOT NULL,
  calendar   TEXT NOT NULL,
  color      TEXT NOT NULL,
  title      TEXT NOT NULL,
  location   TEXT,
  start_date DATE NOT NULL,
  end_date   DATE NOT NULL,
  start_time TEXT,          -- HH:MM in APP_TIME_ZONE; NULL for all-day events
  end_time   TEXT
);
CREATE INDEX IF NOT EXISTS external_events_dates_idx ON external_events (start_date, end_date);

-- ---------- Weekly themes ----------
CREATE TABLE IF NOT EXISTS weekly_themes (
  week_start DATE PRIMARY KEY,   -- the Monday of the week
  theme      TEXT NOT NULL,
  focus      TEXT,
  area_id    INTEGER REFERENCES life_areas(id) ON DELETE SET NULL
);

INSERT INTO settings (key, value) VALUES ('morning_time', '07:00') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('morning_sent', '') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('morning_routine_label', 'Morning Pilates') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('morning_routine_url', 'https://www.youtube.com/watch?v=TA8ocepLf4s') ON CONFLICT (key) DO NOTHING;

-- ---------- Uploaded images (page background, banner) ----------
CREATE TABLE IF NOT EXISTS images (
  key        TEXT PRIMARY KEY CHECK (key IN ('background', 'banner')),
  mime       TEXT NOT NULL,
  data       TEXT NOT NULL,   -- base64; images are resized in the browser before upload
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Daily check-in (mood + water) ----------
CREATE TABLE IF NOT EXISTS daily_log (
  day   DATE PRIMARY KEY,
  mood  SMALLINT CHECK (mood BETWEEN 1 AND 5),
  water SMALLINT NOT NULL DEFAULT 0 CHECK (water BETWEEN 0 AND 40)
);

-- ---------- Journal (one entry per day) ----------
CREATE TABLE IF NOT EXISTS journal (
  day        DATE PRIMARY KEY,
  prompt     TEXT NOT NULL,
  body       TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Budgets (monthly limit per spending category) ----------
CREATE TABLE IF NOT EXISTS budgets (
  category      TEXT PRIMARY KEY,
  monthly_limit NUMERIC(12, 2) NOT NULL CHECK (monthly_limit > 0)
);

-- ---------- Meal prep + shopping list ----------
CREATE TABLE IF NOT EXISTS meal_prep (
  id          SERIAL PRIMARY KEY,
  day         DATE NOT NULL,
  slot        TEXT NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'dinner', 'snack')),
  meal        TEXT NOT NULL,
  ingredients TEXT,
  eaten       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meal_prep_day_idx ON meal_prep (day);

CREATE TABLE IF NOT EXISTS shopping_items (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  source     TEXT,            -- e.g. the meal it came from
  done       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Goals remember when they were completed (for the weekly review).
ALTER TABLE goals ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

INSERT INTO settings (key, value) VALUES
  ('water_goal', '8'), ('dark_mode', 'off'),
  ('review_enabled', 'on'), ('review_time', '18:00'), ('review_sent', '')
ON CONFLICT (key) DO NOTHING;

-- ---------- Paychecks (upcoming pay, shown in Finance) ----------
-- pay_amount: usual take-home per check; pay_anchor: any known payday; pay_every: 'weekly' | 'biweekly'.
INSERT INTO settings (key, value) VALUES ('pay_amount', ''), ('pay_anchor', ''), ('pay_every', 'biweekly')
ON CONFLICT (key) DO NOTHING;

-- A different amount for one payday (overtime, a bonus, a short check).
CREATE TABLE IF NOT EXISTS paycheck_overrides (
  day    DATE PRIMARY KEY,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0)
);

-- ---------- Debts (balances owed, shown in Finance) ----------
CREATE TABLE IF NOT EXISTS debts (
  id               SERIAL PRIMARY KEY,
  name             TEXT NOT NULL,
  balance          NUMERIC(12, 2) NOT NULL CHECK (balance >= 0),
  starting_balance NUMERIC(12, 2) NOT NULL CHECK (starting_balance >= 0),
  min_payment      NUMERIC(12, 2),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
