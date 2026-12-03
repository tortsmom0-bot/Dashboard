import { Shell } from "@/components/Shell";
import { Calendar, Goals, HabitTracker } from "@/components/dash/Middle";
import { Finance, Food, NotesResources, WorkBusiness } from "@/components/dash/Bottom";
import { LifeAreas, Progress, TodaysPlan, WeeklyOverview } from "@/components/dash/Overview";
import {
  getAreaActivity, getAreas, getEvents, getFinance, getGoals, getHabits, getMeals, getNotes, getPlan, getTasks,
} from "@/lib/data";
import { addDays, daysInMonth, monthStart, todayISO, weekDays } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: { m?: string } }) {
  const today = todayISO();
  const week = weekDays(today);
  const month = /^\d{4}-\d{2}$/.test(searchParams.m ?? "") ? searchParams.m! : today.slice(0, 7);
  const mStart = monthStart(today);
  const monthDays: string[] = [];
  for (let d = mStart; d <= today; d = addDays(d, 1)) monthDays.push(d);
  const from = week[0] < mStart ? week[0] : mStart;
  const calTo = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;

  const [areas, activity, plan, habits, events, tasks, goals, meals, finance, notes] = await Promise.all([
    getAreas(), getAreaActivity(from, today), getPlan(today), getHabits(),
    getEvents(addDays(`${month}-01`, -7), addDays(calTo, 7)), getTasks(), getGoals(), getMeals(week), getFinance(), getNotes(),
  ]);

  return (
    <Shell>
    <div className="space-y-4">
      <LifeAreas areas={areas} activity={activity} week={week} />

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <TodaysPlan items={plan} areas={areas} today={today} />
        <WeeklyOverview areas={areas} activity={activity} week={week} today={today} />
        <Progress areas={areas} activity={activity} monthDays={monthDays} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <HabitTracker habits={habits} areas={areas} week={week} today={today} />
        <Calendar month={month} events={events} tasks={tasks} areas={areas} today={today} />
        <Goals goals={goals} areas={areas} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <Food meals={meals} today={today} />
        <Finance f={finance} />
        <div className="space-y-4">
          <WorkBusiness tasks={tasks} today={today} />
          <NotesResources notes={notes} />
        </div>
      </div>
    </div>
    </Shell>
  );
}
