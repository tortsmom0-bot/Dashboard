import { FocusChart } from "@/components/FocusChart";
import { FocusTimer } from "@/components/FocusTimer";
import { Habits } from "@/components/Habits";
import { Notes } from "@/components/Notes";
import { Tasks } from "@/components/Tasks";
import { authEnabled } from "@/lib/auth";
import { getFocusByDay, getHabits, getNotes, getTasks } from "@/lib/data";
import { TIME_ZONE, prettyDate, todayISO } from "@/lib/dates";
import { logout } from "./login/actions";

export const dynamic = "force-dynamic";

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TIME_ZONE }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

export default async function Dashboard() {
  const today = todayISO();
  const [tasks, habits, focus, notes] = await Promise.all([getTasks(), getHabits(), getFocusByDay(7), getNotes()]);

  const doneToday = tasks.filter((t) => t.done).length;
  const open = tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.due_date && t.due_date < today).length;
  const focusToday = focus[focus.length - 1]?.minutes ?? 0;
  const habitsToday = habits.filter((h) => h.days.includes(today)).length;
  const bestStreak = habits.reduce((m, h) => Math.max(m, h.streak), 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">{prettyDate(today)}</p>
          <h1 className="text-2xl font-semibold">{greeting()} 👋</h1>
        </div>
        {authEnabled() && (
          <form action={logout}>
            <button className="btn-ghost">Log out</button>
          </form>
        )}
      </header>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Tasks done today" value={doneToday} sub={`${open.length} still open`} />
        <Stat label="Overdue" value={overdue} sub={overdue ? "Needs attention" : "All caught up"} />
        <Stat label="Focus today" value={`${focusToday}m`} sub={`${Math.round(focus.reduce((s, d) => s + d.minutes, 0) / 6) / 10}h this week`} />
        <Stat label="Habits today" value={`${habitsToday}/${habits.length}`} sub={bestStreak ? `Best streak: ${bestStreak} days` : "Start a streak"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Tasks tasks={tasks} />
          <Habits habits={habits} />
        </div>
        <div className="space-y-6">
          <FocusTimer />
          <FocusChart data={focus} />
          <Notes notes={notes} />
        </div>
      </div>
    </main>
  );
}
