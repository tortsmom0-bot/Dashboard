import Link from "next/link";
import { BarChart3, BookHeart, CheckCircle2, ChevronLeft, ChevronRight, Droplets, Repeat, Smile, Sparkles, Target, Timer, Wallet } from "lucide-react";
import { Shell } from "@/components/Shell";
import { AreaBadgeIcon, Bar, Card } from "@/components/ui";
import { addDays, fmt, todayISO, weekDays } from "@/lib/dates";
import { MOODS } from "@/lib/prompts";
import { getWeekReview, moodLabel } from "@/lib/review";

export const dynamic = "force-dynamic";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Timer; label: string; value: string; sub?: string }) {
  return (
    <div className="card">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-stone-500"><Icon className="h-3.5 w-3.5" /> {label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-800">{value}</p>
      {sub && <p className="text-[11.5px] text-stone-500">{sub}</p>}
    </div>
  );
}

export default async function ReviewPage({ searchParams }: { searchParams: { week?: string } }) {
  const today = todayISO();
  const thisMonday = weekDays(today)[0];
  const asked = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.week ?? "") ? weekDays(searchParams.week!)[0] : thisMonday;
  const monday = asked > thisMonday ? thisMonday : asked;
  const r = await getWeekReview(monday);
  const focus = r.focusByDay.reduce((s, d) => s + d.minutes, 0);
  const maxFocus = Math.max(30, ...r.focusByDay.map((d) => d.minutes));

  return (
    <Shell>
      <div className="space-y-4">
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-stone-500"><BarChart3 className="h-3.5 w-3.5" /> Weekly review</p>
            <h2 className="font-serif text-2xl text-stone-900">
              {fmt(monday, { month: "short", day: "numeric" })} – {fmt(r.sunday, { month: "short", day: "numeric", year: "numeric" })}
            </h2>
            {!r.finished && <p className="text-[12px] text-stone-500">Week in progress: {r.elapsed} of 7 days so far.</p>}
          </div>
          <div className="flex items-center gap-1">
            <Link href={`/review?week=${addDays(monday, -7)}`} className="btn-ghost border border-stone-200" aria-label="Previous week"><ChevronLeft className="h-4 w-4" /></Link>
            {monday !== thisMonday && <Link href="/review" className="btn-ghost border border-stone-200">This week</Link>}
            {monday < thisMonday && <Link href={`/review?week=${addDays(monday, 7)}`} className="btn-ghost border border-stone-200" aria-label="Next week"><ChevronRight className="h-4 w-4" /></Link>}
          </div>
        </div>

        {r.theme && (
          <div className="card flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-[var(--accent)]" />
            <div><p className="text-[11px] uppercase tracking-wide text-stone-500">Theme</p><p className="font-serif text-lg text-stone-800">{r.theme.theme}</p>{r.theme.focus && <p className="text-[12px] text-stone-500">{r.theme.focus}</p>}</div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat icon={CheckCircle2} label="Tasks done" value={String(r.tasksDone.length)} sub={r.plan.total ? `${r.plan.done}/${r.plan.total} plan blocks done` : undefined} />
          <Stat icon={Repeat} label="Habits" value={r.habitRate === null ? "–" : `${r.habitRate}%`} sub={r.habits.length ? `${r.habits.length} habits · ${r.elapsed} days` : "No habits yet"} />
          <Stat icon={Wallet} label="Spent" value={money(r.expense)} sub={r.income ? `Earned ${money(r.income)}` : undefined} />
          <Stat icon={Timer} label="Focus" value={`${Math.round(focus / 6) / 10} h`} sub={`${focus} minutes`} />
          <Stat icon={Smile} label="Mood" value={r.moodAvg === null ? "–" : moodLabel(r.moodAvg).emoji} sub={r.moodAvg === null ? "No check-ins" : `Mostly ${moodLabel(r.moodAvg).label.toLowerCase()}`} />
          <Stat icon={Droplets} label="Water" value={r.waterAvg === null ? "–" : `${Math.round(r.waterAvg * 10) / 10}`} sub={`glasses a day · goal ${r.waterGoal}`} />
          <Stat icon={BookHeart} label="Journal" value={String(r.journalCount)} sub={`entr${r.journalCount === 1 ? "y" : "ies"}`} />
          <Stat icon={Target} label="Goals reached" value={String(r.goalsDone.length)} sub={r.goalsDone.slice(0, 2).join(", ") || undefined} />
        </div>

        <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
          <Card title="Habits" icon={Repeat}>
            {r.habits.length === 0 && <p className="text-[12px] text-stone-500">No habits tracked.</p>}
            <ul className="space-y-2.5">
              {r.habits.map((h) => (
                <li key={h.name} className="flex items-center gap-2.5 text-[12.5px]">
                  <span className="w-32 shrink-0 truncate text-stone-600">{h.name}</span>
                  <Bar value={h.done} max={r.elapsed} color="var(--accent)" />
                  <span className="w-9 text-right text-[11px] tabular-nums text-stone-500">{h.done}/{r.elapsed}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Life areas" icon={Sparkles}>
            <ul className="space-y-2.5">
              {r.areas.map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 text-[12.5px]">
                  <AreaBadgeIcon area={a} size="sm" />
                  <span className="w-28 shrink-0 truncate text-stone-600">{a.name}</span>
                  <Bar value={a.days} max={7} color={a.color} />
                  <span className="w-8 text-right text-[11px] tabular-nums text-stone-500">{a.days}/7</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Mood & focus by day" icon={Smile}>
            <table className="w-full text-center text-[12px]">
              <thead><tr>{weekDays(monday).map((d) => <th key={d} className="th">{fmt(d, { weekday: "short" }).slice(0, 2)}</th>)}</tr></thead>
              <tbody>
                <tr>{r.moods.map((m) => { const x = MOODS.find((y) => y.value === m.mood); return <td key={m.day} className="py-1 text-lg" title={x?.label ?? "No check-in"}>{x ? x.emoji : <span className="text-stone-300">·</span>}</td>; })}</tr>
                <tr>{r.focusByDay.map((d) => (
                  <td key={d.day} className="align-bottom">
                    <div className="mx-auto flex h-16 w-5 items-end" title={`${d.minutes} focus minutes`}>
                      <div className="w-full rounded-t bg-[var(--accent)]" style={{ height: `${(d.minutes / maxFocus) * 100}%`, minHeight: d.minutes ? 3 : 0 }} />
                    </div>
                    <span className="text-[10px] tabular-nums text-stone-400">{d.minutes || ""}</span>
                  </td>
                ))}</tr>
              </tbody>
            </table>
            <p className="mt-1 text-[11px] text-stone-400">Bars show focus minutes.</p>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
          <Card title="Finished this week" icon={CheckCircle2}>
            {r.tasksDone.length + r.goalsDone.length === 0 ? <p className="text-[12px] text-stone-500">Nothing checked off yet.</p> : (
              <ul className="space-y-1 text-[12.5px] text-stone-700">
                {r.goalsDone.map((g) => <li key={`g${g}`}>🎯 {g}</li>)}
                {r.tasksDone.map((t, i) => <li key={`t${i}`}>✓ {t}</li>)}
              </ul>
            )}
          </Card>
          <Card title="Where the money went" icon={Wallet}>
            {r.topSpending.length === 0 ? <p className="text-[12px] text-stone-500">No spending recorded.</p> : (
              <ul className="space-y-2">
                {r.topSpending.map((t) => (
                  <li key={t.category} className="flex items-center gap-2.5 text-[12.5px]">
                    <span className="w-28 shrink-0 truncate text-stone-600">{t.category}</span>
                    <Bar value={t.total} max={r.topSpending[0].total} color="var(--accent)" />
                    <span className="w-16 text-right tabular-nums text-stone-600">{money(t.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </Shell>
  );
}
