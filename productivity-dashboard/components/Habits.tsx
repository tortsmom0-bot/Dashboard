import { addHabit, archiveHabit, toggleHabitDay } from "@/app/actions";
import type { Habit } from "@/lib/data";
import { lastNDays, weekdayShort } from "@/lib/dates";
import { ResettingForm } from "./ResettingForm";
import { SubmitButton } from "./SubmitButton";

export function Habits({ habits }: { habits: Habit[] }) {
  const days = lastNDays(7);
  const today = days[days.length - 1];

  return (
    <section className="card">
      <h2 className="card-title">Habits · last 7 days</h2>

      {habits.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-zinc-500">
                <th className="pb-2 text-left font-normal">Habit</th>
                {days.map((d) => (
                  <th key={d} className={`pb-2 font-normal ${d === today ? "font-semibold text-zinc-900 dark:text-zinc-100" : ""}`}>
                    {weekdayShort(d).slice(0, 2)}
                  </th>
                ))}
                <th className="pb-2 text-right font-normal">Streak</th>
              </tr>
            </thead>
            <tbody>
              {habits.map((h) => {
                const set = new Set(h.days);
                return (
                  <tr key={h.id} className="group">
                    <td className="py-1.5 pr-2">
                      <div className="flex items-center gap-1">
                        <span className="truncate">{h.name}</span>
                        <form action={archiveHabit} className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                          <input type="hidden" name="id" value={h.id} />
                          <SubmitButton className="btn-ghost" title={`Archive ${h.name}`}>✕</SubmitButton>
                        </form>
                      </div>
                    </td>
                    {days.map((d) => {
                      const on = set.has(d);
                      return (
                        <td key={d} className="py-1.5 text-center">
                          <form action={toggleHabitDay}>
                            <input type="hidden" name="id" value={h.id} />
                            <input type="hidden" name="day" value={d} />
                            <SubmitButton
                              title={`${h.name} on ${d}: ${on ? "done" : "not done"}`}
                              className={`h-7 w-7 rounded-md border text-xs transition ${
                                on
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : "border-zinc-300 hover:border-emerald-500 dark:border-zinc-700"
                              } ${d === today ? "ring-2 ring-zinc-300 ring-offset-1 dark:ring-zinc-600 dark:ring-offset-zinc-900" : ""}`}
                            >
                              {on ? "✓" : ""}
                            </SubmitButton>
                          </form>
                        </td>
                      );
                    })}
                    <td className="py-1.5 text-right tabular-nums">
                      {h.streak > 0 ? `🔥 ${h.streak}` : <span className="text-zinc-400">0</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {habits.length === 0 && <p className="py-4 text-center text-sm text-zinc-500">Track something daily — reading, exercise, water.</p>}

      <ResettingForm action={addHabit} className="mt-4 flex gap-2">
        <input name="name" placeholder="New habit" className="input" required maxLength={100} />
        <SubmitButton>Add</SubmitButton>
      </ResettingForm>
    </section>
  );
}
