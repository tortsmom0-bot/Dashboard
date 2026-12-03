import { BarChart3, CalendarCheck, CalendarRange, Copy } from "lucide-react";
import { copyPreviousPlan, deletePlanItem, togglePlanItem } from "@/app/actions";
import type { Area, PlanItem } from "@/lib/data";
import { fmt } from "@/lib/dates";
import { AddPlanForm } from "../forms";
import { SubmitButton } from "../SubmitButton";
import { AddDisclosure, AreaBadgeIcon, AreaChip, Bar, Card, CheckBox, DeleteButton, Pill } from "../ui";

type Activity = Map<number, Set<string>>;

export function LifeAreas({ areas, activity, week }: { areas: Area[]; activity: Activity; week: string[] }) {
  return (
    <Card id="areas" title="Life Areas" right={<Pill>This week</Pill>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {areas.map((a) => {
          const n = week.filter((d) => activity.get(a.id)?.has(d)).length;
          return (
            <div key={a.id} className="rounded-lg border border-stone-200/80 p-3">
              <div className="flex items-center gap-2.5">
                <AreaBadgeIcon area={a} />
                <span className="text-[12.5px] font-medium leading-tight text-stone-700">{a.name}</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Bar value={n} max={7} color={a.color} />
                <span className="text-[11px] tabular-nums text-stone-500">{n}/7</span>
              </div>
            </div>
          );
        })}
      </div>
      {areas.length === 0 && <p className="text-sm text-stone-500">Add life areas in Settings.</p>}
    </Card>
  );
}

export function TodaysPlan({ items, areas, today }: { items: PlanItem[]; areas: Area[]; today: string }) {
  const byId = new Map(areas.map((a) => [a.id, a]));
  return (
    <Card id="plan" title="Today's Plan" icon={CalendarCheck} right={<Pill>Today</Pill>}>
      <p className="-mt-1 mb-3 text-xs text-stone-500">{fmt(today, { month: "short", day: "numeric", year: "numeric" })}</p>
      {items.length === 0 && (
        <div className="rounded-lg border border-dashed border-stone-200 p-4 text-center text-xs text-stone-500">
          <p>No time blocks yet. Add one below.</p>
          <form action={copyPreviousPlan} className="mt-2">
            <SubmitButton className="btn-ghost border border-stone-200"><Copy className="mr-1 h-3 w-3" /> Copy my last plan</SubmitButton>
          </form>
        </div>
      )}
      <ul className="divide-y divide-stone-100">
        {items.map((p) => (
          <li key={p.id} className="group/row flex items-center gap-2.5 py-2">
            <CheckBox action={togglePlanItem} id={p.id} done={p.done} label={p.title} />
            <span className="w-[84px] shrink-0 text-[11px] tabular-nums text-stone-500">
              {p.start_time}{p.end_time ? ` – ${p.end_time}` : ""}
            </span>
            <span className={`min-w-0 flex-1 break-words text-[12.5px] leading-snug ${p.done ? "text-stone-400 line-through" : "text-stone-700"}`}>{p.title}</span>
            <span className="hidden max-w-[104px] shrink-0 sm:inline-flex"><AreaChip area={p.area_id ? byId.get(p.area_id) : undefined} /></span>
            <DeleteButton action={deletePlanItem} id={p.id} label={p.title} />
          </li>
        ))}
      </ul>
      <AddDisclosure label="Add time block"><AddPlanForm areas={areas} /></AddDisclosure>
    </Card>
  );
}

export function WeeklyOverview({ areas, activity, week, today }: { areas: Area[]; activity: Activity; week: string[]; today: string }) {
  return (
    <Card title="Weekly Overview" icon={CalendarRange} right={<Pill>This week</Pill>}>
      <p className="-mt-1 mb-3 text-xs text-stone-500">
        {fmt(week[0], { month: "short", day: "numeric" })} – {fmt(week[6], { month: "short", day: "numeric", year: "numeric" })}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th text-left"><span className="sr-only">Area</span></th>
              {week.map((d) => (
                <th key={d} className={`th text-center ${d === today ? "font-semibold text-stone-800" : ""}`}>
                  {fmt(d, { weekday: "short" }).slice(0, 2)}<br />{fmt(d, { day: "numeric" })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {areas.map((a) => (
              <tr key={a.id}>
                <td className="py-1.5 pr-2">
                  <div className="flex items-center gap-2">
                    <AreaBadgeIcon area={a} size="sm" />
                    <span className="truncate text-[12px] text-stone-600">{a.name}</span>
                  </div>
                </td>
                {week.map((d) => {
                  const on = activity.get(a.id)?.has(d);
                  return (
                    <td key={d} className="py-1.5 text-center">
                      <span
                        title={`${a.name}, ${fmt(d, { weekday: "long" })}: ${on ? "active" : d > today ? "upcoming" : "no activity"}`}
                        className={`inline-block h-3 w-3 rounded-full ${on ? "" : "border border-stone-200"} ${d > today ? "opacity-50" : ""}`}
                        style={on ? { background: a.color } : undefined}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-stone-400">A day counts when you check off a habit or finish a plan block in that area.</p>
    </Card>
  );
}

export function Progress({ areas, activity, monthDays }: { areas: Area[]; activity: Activity; monthDays: string[] }) {
  return (
    <Card title="Progress" icon={BarChart3} right={<Pill>This month</Pill>}>
      <ul className="space-y-3.5">
        {areas.map((a) => {
          const n = monthDays.filter((d) => activity.get(a.id)?.has(d)).length;
          return (
            <li key={a.id} className="flex items-center gap-2.5">
              <AreaBadgeIcon area={a} size="sm" />
              <span className="w-[104px] shrink-0 truncate text-[12px] text-stone-600">{a.name}</span>
              <Bar value={n} max={monthDays.length} color={a.color} />
              <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-stone-500">{n}/{monthDays.length}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[11px] text-stone-400">Active days so far this month.</p>
    </Card>
  );
}
