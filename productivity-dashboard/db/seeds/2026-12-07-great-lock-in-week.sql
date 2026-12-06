-- One-time setup for the week of Mon 2026-12-07 ("The Great Lock In" homework list).
-- scripts/migrate.mjs runs each file in db/seeds once and records it in settings as seed:<file name>.

INSERT INTO weekly_themes (week_start, theme, focus)
VALUES ('2026-12-07', 'The Great Lock In', 'Audacity over potential.')
ON CONFLICT (week_start) DO NOTHING;

INSERT INTO habits (name)
SELECT 'Morning Pilates' WHERE NOT EXISTS (SELECT 1 FROM habits WHERE lower(name) = 'morning pilates' AND NOT archived);

-- This week's homework list as tasks
INSERT INTO tasks (title, priority, due_date) VALUES
  ('Pick the book of the week', 2, '2026-12-07'),
  ('Set up the 2027 journal of it all', 2, '2026-12-07'),
  ('Write a Christmas bucket list', 2, '2026-12-08'),
  ('Do the 2026 year in review audit', 1, '2026-12-10'),
  ('Plan stocking stuffers (list + budget)', 2, '2026-12-11'),
  ('Write a letter to yourself for this time next year', 1, '2026-12-12'),
  ('Write my cringe list', 3, '2026-12-13');

-- Time blocks
INSERT INTO plan_items (day, start_time, end_time, title)
SELECT d::date, '07:00', '07:30', 'Morning Pilates'
FROM generate_series('2026-12-07'::date, '2026-12-13'::date, interval '1 day') AS d;

INSERT INTO plan_items (day, start_time, end_time, title)
SELECT d::date, '21:00', '21:20', 'Read: book of the week'
FROM generate_series('2026-12-07'::date, '2026-12-13'::date, interval '1 day') AS d;

INSERT INTO plan_items (day, start_time, end_time, title) VALUES
  ('2026-12-07', '19:30', '20:00', 'Pick the book of the week'),
  ('2026-12-07', '20:00', '21:00', 'Set up the 2027 journal of it all'),
  ('2026-12-08', '19:30', '20:30', 'Christmas bucket list'),
  ('2026-12-09', '19:30', '21:00', '2026 year in review audit (part 1)'),
  ('2026-12-10', '19:30', '20:30', '2026 year in review audit (part 2)'),
  ('2026-12-11', '19:30', '20:30', 'Stocking stuffer list + budget'),
  ('2026-12-12', '10:00', '11:00', 'Letter to yourself, this time next year'),
  ('2026-12-12', '13:00', '15:00', 'Stocking stuffer shopping'),
  ('2026-12-12', '16:00', '18:00', 'Do one thing from the Christmas bucket list'),
  ('2026-12-13', '10:00', '10:45', 'My cringe list'),
  ('2026-12-13', '17:00', '17:30', 'Weekly review + plan next week');
