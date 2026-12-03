# Productivity Dashboard 

A personal dashboard built with **Next.js 14 (App Router)**, **Neon Postgres** and **Tailwind**, made to deploy on **Vercel**.

- **Tasks**: priority, due dates, overdue and due-today flags. Tasks finished today stay visible until midnight.
- **Habits**: a 7-day check-in grid with streaks. You can back-fill missed days.
- **Focus timer**: 15, 25 or 50 minute sessions. Finished sessions are logged to the database, and you can stop early and log the minutes so far. The timer keeps running through a page reload.
- **Focus chart**: minutes per day for the last 7 days.
- **Quick notes**: pin or delete.
- **Password lock**: one password for the whole dashboard (`DASHBOARD_PASSWORD`), with an httpOnly signed cookie that lasts 30 days.

All changes go through Server Actions. There's no separate API layer.

## Deploy to Vercel + Neon

1. Push this folder to a GitHub repo and **import it in Vercel** (framework: Next.js, no settings to change).
2. In the Vercel project, go to **Storage → Create Database → Neon** (or connect an existing Neon project).
   This sets `DATABASE_URL` for you.
3. Under **Settings → Environment Variables**, add:
   | Name | Value |
   |---|---|
   | `DASHBOARD_PASSWORD` | the password you'll log in with |
   | `AUTH_SECRET` | a long random string (`openssl rand -hex 32`) |
   | `APP_TIME_ZONE` | your IANA zone, e.g. `America/New_York` (decides what "today" means) |
4. Deploy. The `vercel-build` script runs `db/schema.sql` before `next build`. The schema is idempotent, so running it on every deploy is safe.

> Without `DASHBOARD_PASSWORD`, the dashboard is **open to anyone with the URL**. Always set it in production.

## Run locally

```bash
cp .env.example .env.local   # fill in DATABASE_URL (a Neon branch or a local Postgres)
npm install
npm run db:migrate
npm run dev
```

If `DATABASE_URL` points at `*.neon.tech`, `lib/db.ts` uses Neon's serverless HTTP driver: one HTTP round-trip per query and no connection pool to exhaust on serverless. Any other URL (such as `postgres://localhost/...`) uses `node-postgres`, so a plain local Postgres works for development.

## Layout

```
app/
  page.tsx           dashboard (server component, parallel data fetches)
  actions.ts         server actions for tasks, habits, focus and notes
  login/             password screen, login/logout actions
components/          Tasks, Habits, FocusTimer, FocusChart, Notes
lib/db.ts            query helper (Neon HTTP or node-postgres)
lib/data.ts          read queries
lib/dates.ts         time-zone-aware "today" helpers
middleware.ts        password gate
db/schema.sql        tables
scripts/migrate.mjs  applies the schema
```
