import Link from "next/link";
import { BookHeart, GlassWater, Minus, Plus, Smile } from "lucide-react";
import { changeWater, saveWaterGoal, setMood } from "@/app/actions";
import type { DayLog, JournalEntry } from "@/lib/data";
import { fmt } from "@/lib/dates";
import { MOODS, promptFor } from "@/lib/prompts";
import { JournalForm } from "../JournalForm";
import { SubmitButton } from "../SubmitButton";
import { ActionButton, Card, Pill } from "../ui";

export function CheckIn({ logs, today, waterGoal }: { logs: DayLog[]; today: string; waterGoal: number }) {
  const todayLog = logs.find((l) => l.day === today) ?? { day: today, mood: null, water: 0 };
  const glasses = Math.max(waterGoal, todayLog.water);
  return (
    <Card id="checkin" title="Daily Check-in" icon={Smile} right={<Pill>Today</Pill>}>
      <p className="mb-2 text-[12px] text-stone-500">How are you feeling?</p>
      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Mood">
        {MOODS.map((m) => {
          const on = todayLog.mood === m.value;
          return (
            <ActionButton
              key={m.value}
              action={setMood}
              fields={{ mood: m.value, day: today }}
              title={on ? `Mood: ${m.label} (selected; tap to clear)` : `Mood: ${m.label}`}
              className={`flex flex-col items-center gap-0.5 rounded-xl border py-2 transition ${
                on ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-stone-200 hover:border-stone-400"
              }`}
            >
              <span className={`text-2xl leading-none ${todayLog.mood && !on ? "opacity-40 grayscale" : ""}`} aria-hidden>{m.emoji}</span>
              <span className="text-[10.5px] text-stone-500">{m.label}</span>
            </ActionButton>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-[12px] text-stone-500">
          Water: <span className="font-semibold tabular-nums text-stone-800">{todayLog.water}</span> / {waterGoal} glasses
          {todayLog.water >= waterGoal && <span className="ml-1">🎉</span>}
        </p>
        <div className="flex gap-1">
          <ActionButton action={changeWater} fields={{ delta: -1, day: today }} title="One glass less" className="btn-ghost border border-stone-200">
            <Minus className="h-3.5 w-3.5" />
          </ActionButton>
          <ActionButton action={changeWater} fields={{ delta: 1, day: today }} title="Add a glass of water" className="btn px-2.5">
            <Plus className="h-3.5 w-3.5" /> Glass
          </ActionButton>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1" aria-hidden>
        {Array.from({ length: glasses }, (_, i) => (
          <GlassWater
            key={i}
            className={`h-5 w-5 ${i < todayLog.water ? "text-sky-500" : "text-stone-300"}`}
            fill={i < todayLog.water ? "currentColor" : "none"}
            fillOpacity={0.25}
            strokeWidth={1.6}
          />
        ))}
      </div>

      <table className="mt-4 w-full table-fixed text-center text-[11px]">
        <caption className="sr-only">Mood and water, last 7 days</caption>
        <thead>
          <tr>{logs.map((l) => <th key={l.day} className={`th ${l.day === today ? "font-semibold text-stone-700" : ""}`}>{fmt(l.day, { weekday: "short" }).slice(0, 2)}</th>)}</tr>
        </thead>
        <tbody>
          <tr>{logs.map((l) => {
            const m = MOODS.find((x) => x.value === l.mood);
            return <td key={l.day} className="py-0.5 text-base" title={m ? m.label : "No mood"}>{m ? m.emoji : <span className="text-stone-300">·</span>}</td>;
          })}</tr>
          <tr>{logs.map((l) => (
            <td key={l.day} className={`tabular-nums ${l.water >= waterGoal ? "font-semibold text-sky-600" : "text-stone-500"}`} title={`${l.water} glasses`}>
              {l.water ? `${l.water}💧` : "–"}
            </td>
          ))}</tr>
        </tbody>
      </table>

      <details className="mt-2">
        <summary className="cursor-pointer list-none text-[11px] text-stone-400 hover:text-stone-700 [&::-webkit-details-marker]:hidden">Change water goal</summary>
        <form action={saveWaterGoal} className="mt-2 flex items-center gap-2">
          <input name="water_goal" type="number" min={1} max={30} defaultValue={waterGoal} className="input w-20" aria-label="Glasses per day" />
          <span className="text-[12px] text-stone-500">glasses a day</span>
          <SubmitButton className="btn-ghost border border-stone-200">Save</SubmitButton>
        </form>
      </details>
    </Card>
  );
}

export function Journal({ today, entries }: { today: string; entries: JournalEntry[] }) {
  const todays = entries.find((e) => e.day === today);
  const prompt = todays?.prompt ?? promptFor(today);
  const past = entries.filter((e) => e.day !== today).slice(0, 3);
  return (
    <Card
      id="journal"
      title="Journal"
      icon={BookHeart}
      right={<Link href="/journal" className="rounded-md border border-stone-200 px-2 py-0.5 text-[11px] text-stone-500 hover:bg-stone-50">All entries</Link>}
    >
      <p className="mb-2 font-serif text-[16px] italic leading-snug text-stone-700">{prompt}</p>
      <JournalForm key={todays?.body ?? ""} day={today} prompt={prompt} body={todays?.body ?? ""} />
      {past.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-stone-100 pt-3">
          {past.map((e) => (
            <li key={e.day} className="text-[12px]">
              <p className="text-[11px] text-stone-400">{fmt(e.day, { weekday: "short", month: "short", day: "numeric" })} · {e.prompt}</p>
              <p className="line-clamp-2 text-stone-600">{e.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
