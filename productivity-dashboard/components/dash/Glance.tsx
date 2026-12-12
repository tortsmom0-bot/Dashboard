import { Sun } from "lucide-react";
import type { DayLog, Habit, PlanItem, Task } from "@/lib/data";
import { TIME_ZONE } from "@/lib/dates";
import { Celebrate } from "../Celebrate";
import { Card } from "../ui";

function currentHour() {
  return Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TIME_ZONE }).format(new Date()));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** A ring that fills toward a goal and shows a check once it's met. */
function Ring({ label, value, sub, progress, href }: { label: string; value: string; sub: string; progress: number; href: string }) {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const complete = p >= 1;
  const R = 22;
  const C = 2 * Math.PI * R;
  return (
    <a href={href} className="flex items-center gap-3 rounded-lg border border-stone-200/80 p-3 transition hover:bg-stone-50">
      <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0" role="img" aria-label={`${label}: ${Math.round(p * 100)}% of goal`}>
        <g transform="rotate(-90 28 28)">
          <circle cx="28" cy="28" r={R} fill="none" strokeWidth="6" className="stroke-stone-100" />
          <circle
            cx="28" cy="28" r={R} fill="none" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - p)}
            className="ring-fill" style={{ stroke: complete ? "var(--accent-strong)" : "var(--accent)" }}
            opacity={p === 0 ? 0 : 1}
          />
        </g>
        {complete && (
          <text x="28" y="28" dy="0.35em" textAnchor="middle" className="text-[18px] font-bold" style={{ fill: "var(--accent-strong)" }}>✓</text>
        )}
      </svg>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">{label}</p>
        <p className="text-xl font-semibold tabular-nums text-stone-800">{value}</p>
        <p className="truncate text-[11.5px] text-stone-500">{sub}</p>
      </div>
    </a>
  );
}

/** One line that reacts to how the day is going. The most urgent or most rewarding message wins. */
function statusLine(s: {
  hour: number; planLeft: number; planTotal: number; habits: Habit[]; habitsLeft: Habit[];
  water: number; waterGoal: number; overdue: number; dueToday: number;
}): string {
  const planDone = s.planTotal > 0 && s.planLeft === 0;
  const habitsDone = s.habits.length > 0 && s.habitsLeft.length === 0;
  const waterDone = s.water >= s.waterGoal;

  if ((planDone || s.planTotal === 0) && (habitsDone || s.habits.length === 0) && waterDone && (s.planTotal > 0 || s.habits.length > 0))
    return "Everything's done today. Enjoy the rest of it 🎉";

  // Streak at risk: a habit with a streak of 2+ days that hasn't been checked today, late in the day.
  const atRisk = [...s.habitsLeft].filter((h) => h.streak >= 2).sort((a, b) => b.streak - a.streak)[0];
  if (atRisk && s.hour >= 17) return `Your ${atRisk.streak}-day “${atRisk.name}” streak ends tonight. Keep it alive 🔥`;

  if (s.overdue > 0) return `${plural(s.overdue, "overdue task")} ${s.overdue === 1 ? "needs" : "need"} you first.`;
  if (planDone && s.habitsLeft.length > 0) return `Plan done 🎉 ${plural(s.habitsLeft.length, "habit")} left today.`;
  if (habitsDone && s.planLeft > 0) return `All habits done 🔥 ${plural(s.planLeft, "plan block")} to go.`;
  if (s.planTotal > 0 && s.planLeft > 0 && s.planLeft <= 2 && s.planLeft < s.planTotal) return `Just ${plural(s.planLeft, "block")} left on today's plan. You're close.`;
  if (!waterDone && s.hour >= 14 && s.waterGoal - s.water >= Math.ceil(s.waterGoal / 2)) return `Only ${s.water} of ${s.waterGoal} glasses so far. Grab some water 💧`;
  if (s.dueToday > 0) return `${plural(s.dueToday, "task")} due today.`;
  if (s.planTotal > 0 && s.planLeft === s.planTotal) return `${plural(s.planTotal, "block")} on today's plan. Start with the first one.`;
  if (s.planTotal === 0) return "No plan yet today. Add a time block or copy your last plan.";
  return `${s.planTotal - s.planLeft} of ${s.planTotal} plan blocks done. Keep the momentum.`;
}

export function TodayGlance({ plan, habits, tasks, logs, today, waterGoal }: {
  plan: PlanItem[]; habits: Habit[]; tasks: Task[]; logs: DayLog[]; today: string; waterGoal: number;
}) {
  const hour = currentHour();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const planDone = plan.filter((p) => p.done).length;
  const planLeft = plan.length - planDone;
  const habitsLeft = habits.filter((h) => !h.days.includes(today));
  const habitsDone = habits.length - habitsLeft.length;
  const water = logs.find((l) => l.day === today)?.water ?? 0;
  const open = tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.due_date && t.due_date < today).length;
  const dueToday = open.filter((t) => t.due_date === today).length;
  const bestStreak = habits.reduce((m, h) => Math.max(m, h.streak), 0);

  const status = statusLine({ hour, planLeft, planTotal: plan.length, habits, habitsLeft, water, waterGoal, overdue, dueToday });

  return (
    <Card id="today" title={`${greeting} 👋`} icon={Sun}>
      <p className="-mt-1 mb-3 text-[13px] text-stone-600">{status}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Ring
          label="Today's plan" href="#plan"
          value={`${planDone}/${plan.length}`}
          sub={plan.length === 0 ? "No blocks yet" : planLeft === 0 ? "All done" : `${planLeft} to go`}
          progress={plan.length ? planDone / plan.length : 0}
        />
        <Ring
          label="Habits" href="#habits"
          value={`${habitsDone}/${habits.length}`}
          sub={bestStreak > 1 ? `Best streak: ${bestStreak} days` : habits.length ? "Start a streak" : "No habits yet"}
          progress={habits.length ? habitsDone / habits.length : 0}
        />
        <Ring
          label="Water" href="#checkin"
          value={`${water}/${waterGoal}`}
          sub={water >= waterGoal ? "Goal hit 💧" : `${waterGoal - water} glasses to go`}
          progress={water / Math.max(1, waterGoal)}
        />
      </div>
      <Celebrate
        planCleared={plan.length > 0 && planLeft === 0}
        habitsComplete={habits.length > 0 && habitsLeft.length === 0}
        waterHit={water >= waterGoal}
      />
    </Card>
  );
}
