import { Sprout, Plus, CalendarPlus } from "lucide-react";
import { DefaultBannerArt } from "@/components/Banner";
import {
  AddEventForm, AddGoalForm, AddHabitForm, AddNoteForm, AddPlanForm, AddTaskForm, AddTransactionForm,
} from "@/components/forms";
import { Modal } from "@/components/Modal";
import { AddMealPrepForm, AddShoppingForm } from "@/components/dash/MealPrep";
import { todayISO } from "@/lib/dates";
import { Nav } from "@/components/Nav";
import { authEnabled } from "@/lib/auth";
import { getAreas, getSettings } from "@/lib/data";
import { appearanceCss, darkModeScript, resolveAppearance } from "@/lib/appearance";
import { logout } from "@/app/login/actions";

const QUICK_ADD = [
  { label: "Add Task", form: "task" },
  { label: "Add Habit", form: "habit" },
  { label: "Add Goal", form: "goal" },
  { label: "Add Plan Block", form: "plan" },
  { label: "Add Event", form: "event" },
  { label: "Add Expense", form: "expense" },
  { label: "Add Note", form: "note" },
  { label: "Plan a Meal", form: "meal" },
  { label: "Add to Shopping List", form: "shopping" },
] as const;

/** Page frame: banner, title, sidebar (nav, motto, Quick Add, legend). */
export async function Shell({ children }: { children: React.ReactNode }) {
  const [settings, areas] = await Promise.all([getSettings(), getAreas()]);
  const look = resolveAppearance(settings as unknown as Record<string, string>);
  const forms = {
    task: <AddTaskForm />,
    habit: <AddHabitForm areas={areas} />,
    goal: <AddGoalForm areas={areas} />,
    plan: <AddPlanForm areas={areas} />,
    event: <AddEventForm areas={areas} />,
    expense: <AddTransactionForm kind="expense" />,
    note: <AddNoteForm />,
    meal: <AddMealPrepForm today={todayISO()} />,
    shopping: <AddShoppingForm />,
  };

  return (
    <div className="min-h-screen">
      <style id="appearance" dangerouslySetInnerHTML={{ __html: appearanceCss(look) }} />
      <script dangerouslySetInnerHTML={{ __html: darkModeScript(look.dark ?? "off") }} />
      {/* Banner */}
      <div className="relative h-28 overflow-hidden sm:h-36">
        <div className="banner absolute inset-0">
          {settings.banner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.banner} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <DefaultBannerArt />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--bg)]/60" />
        </div>
        {settings.quote && (
          <p className="banner-quote absolute right-6 top-5 hidden max-w-[220px] text-right font-serif text-[15px] italic leading-snug text-stone-700 sm:block">
            {settings.quote}
          </p>
        )}
      </div>

      <div className="mx-auto max-w-[1440px] px-4 pb-12 sm:px-6">
        <div className="relative -mt-9 flex items-end justify-between gap-4">
          <div>
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[var(--bg)] bg-white shadow-sm">
              <Sprout className="h-8 w-8 text-stone-700" strokeWidth={1.6} />
            </div>
            <h1 className="mt-2 font-serif text-3xl text-stone-900 sm:text-[34px]">{settings.title}</h1>
            {settings.subtitle && <p className="mt-1 text-sm text-stone-500">{settings.subtitle}</p>}
          </div>
          {authEnabled() && (
            <form action={logout}>
              <button className="btn-ghost whitespace-nowrap">Log out</button>
            </form>
          )}
        </div>

        <div className="mt-4 space-y-2 lg:hidden">
          <Nav compact />
          {/* Quick Add on phones and tablets: a scrollable row right under the menu */}
          <div className="scroll-fade -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 pr-10" role="group" aria-label="Quick Add">
            {QUICK_ADD.map((q) => (
              <Modal
                key={q.form}
                title={q.label}
                triggerClassName="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-stone-300 px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-50"
                trigger={<><Plus className="h-3.5 w-3.5" /> {q.label.replace(/^Add (to )?/, "")}</>}
              >
                {forms[q.form]}
              </Modal>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)]">
          <aside className="hidden space-y-4 lg:block">
            <div className="hidden lg:block"><Nav /></div>

            {settings.motto && (
              <div className="card hidden flex-col items-center px-5 py-6 text-center lg:flex">
                <Sprout className="mb-3 h-7 w-7 text-[var(--accent)]" strokeWidth={1.6} />
                <p className="font-serif text-[15px] leading-relaxed text-stone-600">{settings.motto}</p>
              </div>
            )}

            <div className="card hidden p-3 lg:block">
              <h2 className="mb-2 flex items-center gap-2 px-1 text-[13px] font-semibold text-stone-800">
                <CalendarPlus className="h-4 w-4" strokeWidth={1.8} /> Quick Add
              </h2>
              <div className="space-y-1.5">
                {QUICK_ADD.map((q) => (
                  <Modal
                    key={q.form}
                    title={q.label}
                    triggerClassName="flex w-full items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-left text-[12.5px] text-stone-600 hover:bg-stone-50"
                    trigger={<><Plus className="h-3.5 w-3.5" /> {q.label}</>}
                  >
                    {forms[q.form]}
                  </Modal>
                ))}
              </div>
            </div>

            <div className="card hidden p-3 lg:block">
              <h2 className="mb-2 px-1 text-[13px] font-semibold text-stone-800">Life Areas</h2>
              <ul className="space-y-1.5 px-1">
                {areas.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 text-[12.5px] text-stone-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} /> {a.name}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <main className="min-w-0">{children}</main>
        </div>
      </div>

    </div>
  );
}
