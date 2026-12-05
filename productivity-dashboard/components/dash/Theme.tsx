import { Pencil, Sparkles } from "lucide-react";
import { clearWeekTheme, saveWeekTheme } from "@/app/actions";
import type { Area, WeekTheme } from "@/lib/data";
import { fmt } from "@/lib/dates";
import { suggestionFor, THEME_IDEAS } from "@/lib/themes";
import { ResettingForm } from "../ResettingForm";
import { SubmitButton } from "../SubmitButton";
import { ActionButton, AreaChip, AreaSelect } from "../ui";

function ThemeForm({ monday, areas, current, label }: { monday: string; areas: Area[]; current?: WeekTheme; label: string }) {
  return (
    <details className="group">
      <summary className="btn-ghost cursor-pointer list-none border border-stone-200 [&::-webkit-details-marker]:hidden">
        <Pencil className="mr-1 h-3 w-3" /> {label}
      </summary>
      <ResettingForm action={saveWeekTheme} closeOnDone className="mt-2 grid gap-2 rounded-lg border border-stone-200 bg-white p-3 sm:grid-cols-[1fr_2fr_auto_auto]">
        <input type="hidden" name="week_start" value={monday} />
        <input name="theme" list="theme-ideas" defaultValue={current?.theme} placeholder="Theme, e.g. Health Reset" className="input" required maxLength={80} />
        <input name="focus" defaultValue={current?.focus ?? ""} placeholder="Focus for the week (optional)" className="input" maxLength={200} />
        <AreaSelect areas={areas} defaultValue={current?.area_id ?? undefined} />
        <SubmitButton>Save</SubmitButton>
        <datalist id="theme-ideas">{THEME_IDEAS.map((t) => <option key={t.theme} value={t.theme} />)}</datalist>
      </ResettingForm>
    </details>
  );
}

export function WeeklyTheme({ monday, nextMonday, themes, areas }: {
  monday: string; nextMonday: string; themes: Map<string, WeekTheme>; areas: Area[];
}) {
  const current = themes.get(monday);
  const next = themes.get(nextMonday);
  const area = current?.area_id ? areas.find((a) => a.id === current.area_id) : undefined;
  const idea = suggestionFor(monday);
  const nextIdea = suggestionFor(nextMonday);
  const tint = area?.color;

  return (
    <section
      className="card relative overflow-hidden"
      style={{ background: `linear-gradient(100deg, ${tint ? `${tint}1f` : "var(--accent-soft)"}, #ffffff 60%)` }}
      aria-label="Weekly theme"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-stone-500">
            <Sparkles className="h-3.5 w-3.5" /> Theme of the week · {fmt(monday, { month: "short", day: "numeric" })} – {fmt(nextMonday, { month: "short", day: "numeric" })}
          </p>
          {current ? (
            <>
              <h2 className="mt-1 font-serif text-2xl text-stone-900">{current.theme}</h2>
              {current.focus && <p className="mt-0.5 text-sm text-stone-600">{current.focus}</p>}
              {area && <div className="mt-2"><AreaChip area={area} /></div>}
            </>
          ) : (
            <>
              <h2 className="mt-1 font-serif text-xl text-stone-500">No theme yet</h2>
              <p className="mt-0.5 text-sm text-stone-500">
                Idea: <span className="font-medium text-stone-700">{idea.theme}</span>, {idea.focus.charAt(0).toLowerCase() + idea.focus.slice(1)}
              </p>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {!current && (
            <ActionButton action={saveWeekTheme} fields={{ week_start: monday, theme: idea.theme, focus: idea.focus }} title={`Use "${idea.theme}" as this week's theme`} className="btn">
              Use this idea
            </ActionButton>
          )}
          <ThemeForm monday={monday} areas={areas} current={current} label={current ? "Edit" : "Choose my own"} />
          {current && (
            <ActionButton action={clearWeekTheme} fields={{ week_start: monday }} title="Clear this week's theme" className="btn-ghost">Clear</ActionButton>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-200/70 pt-2.5 text-[12px] text-stone-500">
        <span>Next week:</span>
        {next ? <span className="font-medium text-stone-700">{next.theme}</span> : <span>not planned (idea: {nextIdea.theme})</span>}
        <ThemeForm monday={nextMonday} areas={areas} current={next} label={next ? "Edit next week" : "Plan next week"} />
      </div>
    </section>
  );
}
