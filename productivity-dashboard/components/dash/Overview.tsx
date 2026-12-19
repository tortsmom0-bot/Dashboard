import Link from "next/link";
import { BarChart3, CalendarCheck, CalendarRange, Copy } from "lucide-react";
import { copyPreviousPlan, deletePlanItem, togglePlanItem } from "@/app/actions";
import type { Area, ExternalEvent, PlanItem } from "@/lib/data";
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

function DaySwitch({ isTomorrow }: { isTomorrow: boolean }) {
  const tab = (on: boolean) =>
    `rounded px-2 py-0.5 text-[11px] transition ${on ? "bg-[var(--accent)] text-white" : "text-stone-500 hover:bg-stone-100 hover:text-stone-800"}`;
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-stone-200 p-0.5" role="group" aria-label="Which day to show">
      <Link href="/#plan" scroll={false} className={tab(!isTomorrow)} aria-current={!isTomorrow ? "true" : undefined}>Today</Link>
      <Link href="/?plan=tomorrow#plan" scroll={false} className={tab(isTomorrow)} aria-current={isTomorrow ? "true" : undefined}>Tomorrow</Link>
    </div>
  );
}

export function TodaysPlan({ items, areas, day, isTomorrow, apple, routine }: {
  items: PlanItem[]; areas: Area[]; day: string; isTomorrow: boolean; apple: ExternalEvent[]; routine?: { label: string; url: string } | null;
}) {
  const today = day;
  const byId = new Map(areas.map((a) => [a.id, a]));
  type Row = { kind: "plan"; key: string; sort: string; p: PlanItem } | { kind: "apple"; key: string; sort: string; e: ExternalEvent };
  const rows: Row[] = [
    ...items.map((p) => ({ kind: "plan" as const, key: `p${p.id}`, sort: p.start_time, p })),
    ...apple.map((e) => ({
      kind: "apple" as const, key: `a${e.id}`, e,
      sort: !e.start_time || e.start_date < today ? "00:00" : e.start_time,
    })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));
  return (
    <Card id="plan" title={isTomorrow ? "Tomorrow's Plan" : "Today's Plan"} icon={CalendarCheck} right={<DaySwitch isTomorrow={isTomorrow} />}>
      <p className="-mt-1 mb-3 text-xs text-stone-500">{fmt(today, { month: "short", day: "numeric", year: "numeric" })}</p>
      {routine && (
        <div className="mb-3 flex items-center gap-2.5 rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2">
          <span aria-hidden className="text-base leading-none">🧘</span>
          <span className="min-w-0 flex-1 text-[12.5px] font-medium text-stone-700">{routine.label}</span>
          {routine.url ? (
            <a href={routine.url} target="_blank" rel="noopener noreferrer" className="btn-ghost border border-stone-200 text-[12px]">Open video</a>
          ) : (
            <a href="/settings#morning" className="text-[11.5px] text-stone-500 underline underline-offset-2">Add link</a>
          )}
        </div>
      )}
      {rows.length === 0 && (
        <div className="rounded-lg border border-dashed border-stone-200 p-4 text-center text-xs text-stone-500">
          <p>{isTomorrow ? "Nothing planned for tomorrow yet. Add a block below." : "No time blocks yet. Add one below."}</p>
          <form action={copyPreviousPlan} className="mt-2">
            <input type="hidden" name="day" value={day} />
            <SubmitButton className="btn-ghost border border-stone-200">
              <Copy className="mr-1 h-3 w-3" /> {isTomorrow ? "Copy today's plan to tomorrow" : "Copy my last plan"}
            </SubmitButton>
          </form>
        </div>
      )}
      <ul className="divide-y divide-stone-100">
        {rows.map((r) => r.kind === "plan" ? (
          <li key={r.key} className="group/row flex items-center gap-2.5 py-2">
            <CheckBox action={togglePlanItem} id={r.p.id} done={r.p.done} label={r.p.title} />
            <span className="w-[84px] shrink-0 text-[11px] tabular-nums text-stone-500">
              {r.p.start_time}{r.p.end_time ? ` – ${r.p.end_time}` : ""}
            </span>
            <span className={`min-w-0 flex-1 break-words text-[12.5px] leading-snug ${r.p.done ? "text-stone-400 line-through" : "text-stone-700"}`}>{r.p.title}</span>
            <span className="hidden max-w-[104px] shrink-0 sm:inline-flex"><AreaChip area={r.p.area_id ? byId.get(r.p.area_id) : undefined} /></span>
            <DeleteButton action={deletePlanItem} id={r.p.id} label={r.p.title} />
          </li>
        ) : (
          <li key={r.key} className="flex items-center gap-2.5 py-2" title={`From your Apple Calendar (${r.e.calendar})${r.e.location ? ` · ${r.e.location}` : ""}`}>
            <span className="h-4 w-4 shrink-0 rounded-full border-2" style={{ borderColor: r.e.color }} aria-hidden />
            <span className="w-[84px] shrink-0 text-[11px] tabular-nums text-stone-500">
              {!r.e.start_time ? "All day" : r.e.start_date < today ? "Continues" : `${r.e.start_time}${r.e.end_time && r.e.end_date === today ? ` – ${r.e.end_time}` : ""}`}
            </span>
            <span className="min-w-0 flex-1 break-words text-[12.5px] leading-snug text-stone-700">
              {r.e.title}{r.e.location && <span className="text-stone-400"> · {r.e.location}</span>}
            </span>
            <span className="chip hidden max-w-[104px] shrink-0 bg-stone-100 text-stone-500 sm:inline-flex">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: r.e.color }} /><span className="truncate">{r.e.calendar}</span>
            </span>
            <span className="w-5 shrink-0" />
          </li>
        ))}
      </ul>
      <AddDisclosure label={isTomorrow ? "Add block for tomorrow" : "Add time block"}><AddPlanForm areas={areas} day={day} /></AddDisclosure>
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
                <th key={d} className={`th w-7 text-center text-[10px] uppercase leading-tight tracking-wide ${d === today ? "font-semibold text-stone-800" : ""}`}>
                  {fmt(d, { weekday: "short" }).slice(0, 2)}<br /><span className="text-[12px] normal-case tracking-normal tabular-nums">{fmt(d, { day: "numeric" })}</span>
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
