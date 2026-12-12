import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, CalendarDays, Grid3x3, Target } from "lucide-react";
import { archiveHabit, deleteEvent, deleteGoal, toggleGoal, toggleHabitDay } from "@/app/actions";
import type { Area, CalEvent, ExternalEvent, Goal, Habit, Task } from "@/lib/data";
import { addDays, addMonths, daysInMonth, fmt } from "@/lib/dates";
import { AddEventForm, AddGoalForm, AddHabitForm } from "../forms";
import { ActionButton, AddDisclosure, AreaBadgeIcon, Card, CheckBox, DeleteButton, Pill, shade } from "../ui";

export function HabitTracker({ habits, areas, week, today }: { habits: Habit[]; areas: Area[]; week: string[]; today: string }) {
  const byId = new Map(areas.map((a) => [a.id, a]));
  return (
    <Card id="habits" title="Habit Tracker" icon={Grid3x3} right={<Pill>This week</Pill>}>
      {habits.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th text-left">Habit</th>
                {week.map((d) => (
                  <th key={d} className={`th text-center ${d === today ? "font-semibold text-stone-800" : ""}`}>
                    {fmt(d, { weekday: "short" }).slice(0, 2)}<br />{fmt(d, { day: "numeric" })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {habits.map((h) => {
                const set = new Set(h.days);
                const area = h.area_id ? byId.get(h.area_id) : undefined;
                return (
                  <tr key={h.id} className="group/row">
                    <td className="py-1.5 pr-2">
                      <div className="flex items-center gap-2">
                        <AreaBadgeIcon area={area} size="sm" />
                        <span className="truncate text-[12.5px] text-stone-700">{h.name}</span>
                        {h.streak > 1 && <span className="text-[10.5px] text-stone-400" title="Current streak">{h.streak}d</span>}
                        <ActionButton action={archiveHabit} fields={{ id: h.id }} title={`Remove habit "${h.name}"`} className="row-action">×</ActionButton>
                      </div>
                    </td>
                    {week.map((d) => {
                      const on = set.has(d);
                      const future = d > today;
                      return (
                        <td key={d} className="py-1.5 text-center">
                          {future ? (
                            <span className="inline-block h-[18px] w-[18px] rounded-full border border-dashed border-stone-200" title="Upcoming" />
                          ) : (
                            <ActionButton
                              action={toggleHabitDay}
                              fields={{ id: h.id, day: d }}
                              title={`${h.name}, ${fmt(d, { weekday: "long" })}: ${on ? "done" : "not done"}`}
                              className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border transition ${
                                on ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-stone-300 hover:border-[var(--accent)]"
                              }`}
                            >
                              {on && <Check className="check-pop h-3 w-3" strokeWidth={3} />}
                            </ActionButton>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-3 text-center text-xs text-stone-500">No habits yet. Try Workout, Read or 8h sleep.</p>
      )}
      <AddDisclosure label="New habit"><AddHabitForm areas={areas} /></AddDisclosure>
    </Card>
  );
}

export function Calendar({ month, events, tasks, areas, today, apple }: {
  month: string; events: CalEvent[]; tasks: Task[]; areas: Area[]; today: string; apple: ExternalEvent[];
}) {
  const byId = new Map(areas.map((a) => [a.id, a]));
  const first = `${month}-01`;
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const total = Math.ceil((lead + daysInMonth(month)) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => addDays(first, i - lead));
  type Item = { key: string; title: string; tip?: string; area?: Area; eventId?: number; color?: string };
  const items = new Map<string, Item[]>();
  const push = (day: string, v: Item) => {
    if (!items.has(day)) items.set(day, []);
    items.get(day)!.push(v);
  };
  for (const e of events) push(e.day, { key: `e${e.id}`, title: e.title, area: e.area_id ? byId.get(e.area_id) : undefined, eventId: e.id });
  for (const e of apple) {
    for (let d = e.start_date; d <= e.end_date && d <= cells[cells.length - 1]; d = addDays(d, 1)) {
      push(d, { key: `a${e.id}-${d}`, title: e.title, tip: `${e.start_time && d === e.start_date ? `${e.start_time} ` : ""}${e.title} (${e.calendar})`, color: e.color });
    }
  }
  for (const [, list] of items) list.sort((a, b) => Number(!!b.color) - Number(!!a.color));
  for (const t of tasks) if (t.due_date && !t.done) push(t.due_date, { key: `t${t.id}`, title: `Due: ${t.title}` });

  return (
    <Card
      id="calendar"
      title="Calendar"
      icon={CalendarDays}
      right={
        <div className="flex items-center gap-1">
          <Link href={`/?m=${addMonths(month, -1)}#calendar`} className="btn-ghost" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Link>
          <Link href="/#calendar" className="rounded-md border border-stone-200 px-2 py-0.5 text-[11px] text-stone-500 hover:bg-stone-50">Today</Link>
          <Link href={`/?m=${addMonths(month, 1)}#calendar`} className="btn-ghost" aria-label="Next month"><ChevronRight className="h-4 w-4" /></Link>
        </div>
      }
    >
      <p className="-mt-1 mb-2 text-xs text-stone-500">{fmt(first, { month: "long", year: "numeric" })}</p>
      <div className="grid grid-cols-7 text-center">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="th">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-stone-100 bg-stone-100">
        {cells.map((d) => {
          const list = items.get(d) ?? [];
          const inMonth = d.startsWith(month);
          return (
            <div key={d} className={`min-h-[58px] bg-white p-1 ${inMonth ? "" : "bg-stone-50/70"}`}>
              <div className={`mb-0.5 text-center text-[10.5px] ${d === today ? "mx-auto w-5 rounded-full bg-stone-800 font-semibold text-white" : inMonth ? "text-stone-500" : "text-stone-300"}`}>
                {Number(d.slice(8))}
              </div>
              <div className="space-y-0.5">
                {list.slice(0, 2).map((it) => (
                  <div
                    key={it.key}
                    title={it.tip ?? it.title}
                    className="group/row flex items-center gap-0.5 truncate rounded px-1 py-px text-[9.5px] leading-tight"
                    style={{ background: `${it.area?.color ?? it.color ?? "#a8a29e"}26`, color: it.area ? shade(it.area.color) : it.color ? shade(it.color) : "#78716c" }}
                  >
                    <span className="truncate">{it.title}</span>
                    {it.eventId && (
                      <form action={deleteEvent} className="ml-auto hidden group-hover/row:block">
                        <input type="hidden" name="id" value={it.eventId} />
                        <button title={`Delete "${it.title}"`} className="leading-none">×</button>
                      </form>
                    )}
                  </div>
                ))}
                {list.length > 2 && <div className="px-1 text-[9.5px] text-stone-400" title={list.slice(2).map((i) => i.title).join(", ")}>+{list.length - 2} more</div>}
              </div>
            </div>
          );
        })}
      </div>
      <AddDisclosure label="New event"><AddEventForm areas={areas} /></AddDisclosure>
    </Card>
  );
}

const HORIZONS = [
  { key: "short", label: "Short Term (1–3 months)" },
  { key: "medium", label: "Medium Term (3–12 months)" },
  { key: "long", label: "Long Term (1+ years)" },
] as const;

export function Goals({ goals, areas }: { goals: Goal[]; areas: Area[] }) {
  return (
    <Card id="goals" title="Goals" icon={Target} right={<Pill>This year</Pill>}>
      <div className="space-y-4">
        {HORIZONS.map((h) => {
          const list = goals.filter((g) => g.horizon === h.key);
          return (
            <div key={h.key}>
              <h3 className="mb-1.5 text-[12px] font-semibold text-stone-700">{h.label}</h3>
              {list.length === 0 && <p className="text-[11.5px] text-stone-400">Nothing here yet.</p>}
              <ul className="space-y-1">
                {list.map((g) => (
                  <li key={g.id} className="group/row flex items-center gap-2">
                    <CheckBox action={toggleGoal} id={g.id} done={g.done} label={g.title} />
                    <span className={`min-w-0 flex-1 truncate text-[12.5px] ${g.done ? "text-stone-400 line-through" : "text-stone-600"}`}>{g.title}</span>
                    <DeleteButton action={deleteGoal} id={g.id} label={g.title} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <AddDisclosure label="New goal"><AddGoalForm areas={areas} /></AddDisclosure>
    </Card>
  );
}
