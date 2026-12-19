import { Shell } from "@/components/Shell";
import { Calendar, Goals, HabitTracker } from "@/components/dash/Middle";
import { Finance, Food, NotesResources, WorkBusiness } from "@/components/dash/Bottom";
import { LifeAreas, Progress, TodaysPlan, WeeklyOverview } from "@/components/dash/Overview";
import { WeeklyTheme } from "@/components/dash/Theme";
import { TodayGlance } from "@/components/dash/Glance";
import { CheckIn, Journal } from "@/components/dash/Wellbeing";
import { MealPrepShopping } from "@/components/dash/MealPrep";
import { syncIfStale } from "@/lib/applecal";
import {
  getAreaActivity, getAreas, getBudgets, getDailyLogs, getEvents, getJournal, getMealPrep, getSetting, getSettings, getShopping, getExternalEvents, getThemes, getFinance, getPaychecks, getDebts, getGoals, getHabits, getMeals, getNotes, getPlan, getTasks,
} from "@/lib/data";
import { morningRoutine } from "@/lib/morning";
import { addDays, daysInMonth, monthStart, todayISO, weekDays } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: { m?: string; plan?: string } }) {
  const today = todayISO();
  const week = weekDays(today);
  const month = /^\d{4}-\d{2}$/.test(searchParams.m ?? "") ? searchParams.m! : today.slice(0, 7);
  const mStart = monthStart(today);
  const monthDays: string[] = [];
  for (let d = mStart; d <= today; d = addDays(d, 1)) monthDays.push(d);
  const from = week[0] < mStart ? week[0] : mStart;
  const calTo = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;

  const tomorrow = addDays(today, 1);
  const showTomorrow = searchParams.plan === "tomorrow";
  const planDay = showTomorrow ? tomorrow : today;
  const nextMonday = addDays(week[0], 7);
  const calFrom = addDays(`${month}-01`, -7);
  await syncIfStale(30);

  const [areas, activity, plan, habits, events, tasks, goals, meals, finance, notes, apple, themes] = await Promise.all([
    getAreas(), getAreaActivity(from, today), getPlan(today), getHabits(),
    getEvents(calFrom, addDays(calTo, 7)), getTasks(), getGoals(), getMeals(week), getFinance(), getNotes(),
    getExternalEvents(calFrom < today ? calFrom : today, addDays(calTo, 7) > tomorrow ? addDays(calTo, 7) : tomorrow),
    getThemes([week[0], nextMonday]),
  ]);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const [logs, waterGoal, journal, budgets, prep, shopping, pay, debts, settings] = await Promise.all([
    getDailyLogs(last7), getSetting("water_goal", "8"), getJournal(4), getBudgets(), getMealPrep(today, addDays(today, 6)), getShopping(), getPaychecks(4, today), getDebts(),
    getSettings(),
  ]);
  const routine = morningRoutine(settings);
  const appleOnPlanDay = apple.filter((e) => e.start_date <= planDay && e.end_date >= planDay);
  const shownPlan = showTomorrow ? await getPlan(tomorrow) : plan;

  return (
    <Shell>
    <div className="space-y-4">
      <TodayGlance plan={plan} habits={habits} tasks={tasks} logs={logs} today={today} waterGoal={Number(waterGoal) || 8} />
      <WeeklyTheme monday={week[0]} nextMonday={nextMonday} themes={themes} areas={areas} />
      <LifeAreas areas={areas} activity={activity} week={week} />

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <TodaysPlan items={shownPlan} areas={areas} day={planDay} isTomorrow={showTomorrow} apple={appleOnPlanDay} routine={routine} />
        <CheckIn logs={logs} today={today} waterGoal={Number(waterGoal) || 8} />
        <Journal today={today} entries={journal} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <WeeklyOverview areas={areas} activity={activity} week={week} today={today} />
        <Progress areas={areas} activity={activity} monthDays={monthDays} />
        <HabitTracker habits={habits} areas={areas} week={week} today={today} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <Calendar month={month} events={events} tasks={tasks} areas={areas} today={today} apple={apple} />
        <Goals goals={goals} areas={areas} />
        <Food meals={meals} today={today} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <Finance f={finance} budgets={budgets} pay={pay} debts={debts} />
        <div className="xl:col-span-2"><MealPrepShopping prep={prep} items={shopping} today={today} /></div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <WorkBusiness tasks={tasks} today={today} />
        <NotesResources notes={notes} />
      </div>
    </div>
    </Shell>
  );
}
