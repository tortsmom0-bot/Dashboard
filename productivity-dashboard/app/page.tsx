import { Shell } from "@/components/Shell";
import { Calendar, Goals, HabitTracker } from "@/components/dash/Middle";
import { Finance, Food, NotesResources, WorkBusiness } from "@/components/dash/Bottom";
import { LifeAreas, Progress, TodaysPlan, WeeklyOverview } from "@/components/dash/Overview";
import { WeeklyTheme } from "@/components/dash/Theme";
import { syncIfStale } from "@/lib/applecal";
import {
  getAreaActivity, getAreas, getEvents, getExternalEvents, getThemes, getFinance, getGoals, getHabits, getMeals, getNotes, getPlan, getTasks,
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

  const nextMonday = addDays(week[0], 7);
  const calFrom = addDays(`${month}-01`, -7);
  await syncIfStale(30);

  const [areas, activity, plan, habits, events, tasks, goals, meals, finance, notes, apple, themes] = await Promise.all([
    getAreas(), getAreaActivity(from, today), getPlan(today), getHabits(),
    getEvents(calFrom, addDays(calTo, 7)), getTasks(), getGoals(), getMeals(week), getFinance(), getNotes(),
    getExternalEvents(calFrom < today ? calFrom : today, addDays(calTo, 7) > today ? addDays(calTo, 7) : today),
    getThemes([week[0], nextMonday]),
  ]);
  const appleToday = apple.filter((e) => e.start_date <= today && e.end_date >= today);

  return (
    <Shell>
    <div className="space-y-4">
      <WeeklyTheme monday={week[0]} nextMonday={nextMonday} themes={themes} areas={areas} />
      <LifeAreas areas={areas} activity={activity} week={week} />

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <TodaysPlan items={plan} areas={areas} today={today} apple={appleToday} />
        <WeeklyOverview areas={areas} activity={activity} week={week} today={today} />
        <Progress areas={areas} activity={activity} monthDays={monthDays} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <HabitTracker habits={habits} areas={areas} week={week} today={today} />
        <Calendar month={month} events={events} tasks={tasks} areas={areas} today={today} apple={apple} />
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
