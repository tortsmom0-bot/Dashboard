import { addTask, deleteTask, toggleTask } from "@/app/actions";
import type { Task } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { ResettingForm } from "./ResettingForm";
import { SubmitButton } from "./SubmitButton";

const PRIORITY = {
  1: { label: "High", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  2: { label: "Med", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  3: { label: "Low", cls: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400" },
} as const;

function dueLabel(due: string, today: string) {
  if (due < today) return { text: `Overdue · ${due.slice(5)}`, cls: "text-red-600 dark:text-red-400 font-medium" };
  if (due === today) return { text: "Due today", cls: "text-amber-700 dark:text-amber-400 font-medium" };
  return { text: `Due ${due.slice(5)}`, cls: "text-zinc-500" };
}

export function Tasks({ tasks }: { tasks: Task[] }) {
  const today = todayISO();
  const open = tasks.filter((t) => !t.done);
  const finished = tasks.filter((t) => t.done);

  return (
    <section className="card">
      <h2 className="card-title">Tasks · {open.length} open</h2>

      <ResettingForm action={addTask} className="mb-4 flex flex-wrap gap-2">
        <input name="title" placeholder="What needs doing?" className="input min-w-0 flex-1" required maxLength={300} />
        <select name="priority" defaultValue="2" className="input w-auto" aria-label="Priority">
          <option value="1">High</option>
          <option value="2">Medium</option>
          <option value="3">Low</option>
        </select>
        <input name="due_date" type="date" className="input w-auto" aria-label="Due date" />
        <SubmitButton>Add</SubmitButton>
      </ResettingForm>

      {tasks.length === 0 && <p className="py-6 text-center text-sm text-zinc-500">Nothing on your plate. Add a task above.</p>}

      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {[...open, ...finished].map((t) => {
          const due = t.due_date && !t.done ? dueLabel(t.due_date, today) : null;
          return (
            <li key={t.id} className="group flex items-center gap-3 py-2">
              <form action={toggleTask}>
                <input type="hidden" name="id" value={t.id} />
                <SubmitButton
                  title={t.done ? "Mark as not done" : "Mark as done"}
                  className={`flex h-5 w-5 items-center justify-center rounded-md border text-xs ${
                    t.done ? "border-blue-600 bg-blue-600 text-white" : "border-zinc-400 hover:border-blue-600"
                  }`}
                >
                  {t.done ? "✓" : ""}
                </SubmitButton>
              </form>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm ${t.done ? "text-zinc-400 line-through" : ""}`}>{t.title}</p>
                {due && <p className={`text-xs ${due.cls}`}>{due.text}</p>}
              </div>
              {!t.done && (
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${PRIORITY[t.priority].cls}`}>
                  {PRIORITY[t.priority].label}
                </span>
              )}
              <form action={deleteTask} className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                <input type="hidden" name="id" value={t.id} />
                <SubmitButton className="btn-ghost" title="Delete task">✕</SubmitButton>
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
