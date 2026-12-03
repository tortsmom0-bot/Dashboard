# Life Planner & Tracker

A personal planner and tracker built with **Next.js 14 (App Router)**, **Neon Postgres** and **Tailwind**, made to deploy on **Vercel**.

**Sections (everything is saved to the database):**
- **Life Areas**: seven areas to start (Health & Fitness, Finance, Work, Business, Food & Nutrition, Reading, Knowledge & Research). Each shows how many days this week you were active in it. A day counts when you check off a habit or finish a plan block in that area.
- **Today's Plan**: time blocks for the day, tagged by area. "Copy my last plan" reuses your most recent day.
- **Weekly Overview** and **Progress**: area activity for this week and for this month.
- **Habit Tracker**: a Monday–Sunday grid with streaks. Each habit can belong to an area.
- **Calendar**: month view of events, plus tasks on their due dates.
- **Goals**: short, medium and long term.
- **Food & Nutrition**: breakfast, lunch, dinner and calories for each day of the week.
- **Finance**: income, expenses and savings this month compared with last month, plus recent transactions.
- **Work & Business**: work tasks and a research/knowledge list.
- **Notes & Resources**: notes and quick links.
- **Quick Add** in the sidebar, the **Focus Timer** page (pomodoro plus a minutes chart), and **Settings**, where you edit the title, quote, banner image and life areas (rename, recolor, change the icon, add, hide).
- **Password lock**: one password for the whole dashboard (`DASHBOARD_PASSWORD`).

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
  settings/, focus/  settings page, focus timer page
  actions.ts         every server action (form handlers)
  login/             password screen, login/logout actions
components/
  Shell.tsx          banner, title and sidebar around every page
  dash/              dashboard sections (Overview, Middle, Bottom)
  forms.tsx          add forms shared by the sections and Quick Add
  ui.tsx             cards, chips, bars, checkboxes
lib/db.ts            query helper (Neon HTTP or node-postgres)
lib/data.ts          read queries
lib/icons.tsx        icons available for life areas
lib/dates.ts         time-zone-aware "today" helpers
middleware.ts        password gate
db/schema.sql        tables
scripts/migrate.mjs  applies the schema
```
