-- One-time setup for the week of Mon 2026-12-07 ("The Great Lock In" homework list), fitted to jada's schedule:
-- up 6:15-6:30, work from home 8 AM-4 PM on weekdays, dog walk after breakfast.
-- scripts/migrate.mjs runs each file in db/seeds once and records it in settings as seed:<file name>.

-- Replace earlier drafts of this week (v1-v4) if a preview build already applied them.
DELETE FROM plan_items
WHERE day BETWEEN '2026-12-07' AND '2026-12-13' AND NOT done AND title IN (
  'Morning Pilates', 'Breakfast', 'Dog walk', 'Work', 'Read: book of the week', 'Pick the book of the week', 'Set up the 2027 journal of it all',
  'Christmas bucket list', '2026 year in review audit (part 1)', '2026 year in review audit (part 2)',
  'Stocking stuffer list + budget', 'Letter to yourself, this time next year', 'Stocking stuffer shopping',
  'Do one thing from the Christmas bucket list', 'My cringe list', 'Weekly review + plan next week',
  'Plan the day: calendar, inbox, top 3', 'Focus: case notes + documentation', 'Break: stretch + water',
  'Calls, meetings + client follow-ups', 'Lunch away from the desk', 'Fresh air with the dog',
  'Focus: caseload review + case work', 'Break: move + refill water', 'Emails, admin + follow-ups',
  'Wrap up: tomorrow''s top 3', 'Lunch', 'Book of the week: A Night with Ms. Grinch', 'Reset for the week: meal prep, laundry, tidy');
DELETE FROM tasks WHERE title = 'Pick the book of the week: A Night with Ms. Grinch';
DELETE FROM tasks WHERE NOT done AND title IN (
  'Pick the book of the week', 'Set up the 2027 journal of it all', 'Write a Christmas bucket list',
  'Do the 2026 year in review audit', 'Plan stocking stuffers (list + budget)',
  'Write a letter to yourself for this time next year', 'Write my cringe list');

INSERT INTO weekly_themes (week_start, theme, focus)
VALUES ('2026-12-07', 'The Great Lock In', 'Audacity over potential.')
ON CONFLICT (week_start) DO NOTHING;

INSERT INTO habits (name)
SELECT 'Morning Pilates' WHERE NOT EXISTS (SELECT 1 FROM habits WHERE lower(name) = 'morning pilates' AND NOT archived);
INSERT INTO habits (name)
SELECT 'Dog walk' WHERE NOT EXISTS (SELECT 1 FROM habits WHERE lower(name) = 'dog walk' AND NOT archived);

-- This week's homework list as tasks
INSERT INTO tasks (title, priority, due_date, done, completed_at) VALUES
  ('Pick the book of the week: A Night with Ms. Grinch', 2, '2026-12-07', TRUE, now());
INSERT INTO tasks (title, priority, due_date) VALUES
  ('Set up the 2027 journal of it all', 2, '2026-12-07'),
  ('Write a Christmas bucket list', 2, '2026-12-08'),
  ('Do the 2026 year in review audit', 1, '2026-12-10'),
  ('Plan stocking stuffers (list + budget)', 2, '2026-12-11'),
  ('Write a letter to yourself for this time next year', 1, '2026-12-12'),
  ('Write my cringe list', 3, '2026-12-13');

-- Weekdays (Mon-Fri): morning routine, then a structured workday. Swap any block for a meeting when one lands there.
INSERT INTO plan_items (day, start_time, end_time, title)
SELECT d::date, t.s::time, t.e::time, t.title
FROM generate_series('2026-12-07'::date, '2026-12-11'::date, interval '1 day') AS d,
  (VALUES ('06:35', '07:05', 'Morning Pilates'),
          ('07:05', '07:25', 'Breakfast'),
          ('07:25', '07:50', 'Dog walk'),
          ('08:00', '08:15', 'Plan the day: calendar, inbox, top 3'),
          ('08:15', '10:00', 'Focus: case notes + documentation'),
          ('10:00', '10:10', 'Break: stretch + water'),
          ('10:10', '12:00', 'Calls, meetings + client follow-ups'),
          ('12:00', '12:45', 'Lunch away from the desk'),
          ('12:45', '13:00', 'Fresh air with the dog'),
          ('13:00', '14:30', 'Focus: caseload review + case work'),
          ('14:30', '14:40', 'Break: move + refill water'),
          ('14:40', '15:45', 'Emails, admin + follow-ups'),
          ('15:45', '16:00', 'Wrap up: tomorrow''s top 3')) AS t(s, e, title);

-- Weekend mornings (Sat-Sun): same routine, an hour later
INSERT INTO plan_items (day, start_time, end_time, title)
SELECT d::date, t.s::time, t.e::time, t.title
FROM generate_series('2026-12-12'::date, '2026-12-13'::date, interval '1 day') AS d,
  (VALUES ('07:35', '08:05', 'Morning Pilates'),
          ('08:05', '08:30', 'Breakfast'),
          ('08:30', '09:00', 'Dog walk')) AS t(s, e, title);

-- Book of the week every evening
INSERT INTO plan_items (day, start_time, end_time, title)
SELECT d::date, '20:00', '20:20', 'Book of the week: A Night with Ms. Grinch'
FROM generate_series('2026-12-07'::date, '2026-12-13'::date, interval '1 day') AS d;

-- Homework blocks: after work on weekdays, daytime on the weekend
INSERT INTO plan_items (day, start_time, end_time, title) VALUES
  ('2026-12-07', '16:30', '17:30', 'Set up the 2027 journal of it all'),
  ('2026-12-08', '16:30', '17:30', 'Christmas bucket list'),
  ('2026-12-09', '16:30', '18:00', '2026 year in review audit (part 1)'),
  ('2026-12-10', '16:30', '17:30', '2026 year in review audit (part 2)'),
  ('2026-12-11', '16:30', '17:30', 'Stocking stuffer list + budget'),
  ('2026-12-12', '10:00', '11:00', 'Letter to yourself, this time next year'),
  ('2026-12-12', '13:00', '15:00', 'Stocking stuffer shopping'),
  ('2026-12-12', '16:00', '18:00', 'Do one thing from the Christmas bucket list'),
  ('2026-12-12', '12:00', '13:00', 'Lunch'),
  ('2026-12-13', '10:00', '10:45', 'My cringe list'),
  ('2026-12-13', '12:00', '13:00', 'Lunch'),
  ('2026-12-13', '13:00', '15:00', 'Reset for the week: meal prep, laundry, tidy'),
  ('2026-12-13', '17:00', '17:30', 'Weekly review + plan next week');

-- Morning message lands as she wakes up, before Pilates (only if still on the 7:00 default).
UPDATE settings SET value = '06:30' WHERE key = 'morning_time' AND value = '07:00';

-- Books list, pinned in Notes & Resources
INSERT INTO notes (body, pinned)
SELECT E'📚 Books\nNow: A Night with Ms. Grinch\nUp next: A Novel Christmas by Charity Shane\nUp next: Naughty or Nice by Eric Jerome Dickey', TRUE
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE body LIKE '📚 Books%');
