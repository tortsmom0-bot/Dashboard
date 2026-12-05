import { ArrowDown, ArrowUp, Briefcase, Library, Link2, Pin, Utensils, Wallet } from "lucide-react";
import { clearMeal, deleteBudget, deleteNote, deleteTask, deleteTransaction, saveBudget, toggleTask, togglePinNote } from "@/app/actions";
import type { Budget, Debt, PaySchedule } from "@/lib/data";
import { Debts } from "./Debts";
import { Paychecks } from "./Paychecks";
import { ResettingForm } from "../ResettingForm";
import { SubmitButton } from "../SubmitButton";
import type { Meal, Note, Task, Txn } from "@/lib/data";
import { fmt } from "@/lib/dates";
import { AddNoteForm, AddTaskForm, AddTransactionForm, MealForm } from "../forms";
import { ActionButton, AddDisclosure, Card, CheckBox, DeleteButton, Pill } from "../ui";

export function Food({ meals, today }: { meals: Meal[]; today: string }) {
  const logged = meals.filter((m) => m.calories);
  const avg = logged.length ? Math.round(logged.reduce((s, m) => s + (m.calories ?? 0), 0) / logged.length) : null;
  return (
    <Card id="food" title="Food & Nutrition" icon={Utensils} right={<Pill>This week</Pill>}>
      <div className="overflow-x-auto">
        <table className="w-full text-[12px]">
          <thead>
            <tr className="border-b border-stone-100 text-left">
              <th className="th">Day</th><th className="th">Breakfast</th><th className="th">Lunch</th><th className="th">Dinner</th>
              <th className="th pl-1 text-right">kcal</th>
            </tr>
          </thead>
          <tbody>
            {meals.map((m) => {
              const empty = !m.breakfast && !m.lunch && !m.dinner && !m.calories;
              return (
                <tr key={m.day} className={`group/row border-b border-stone-50 ${m.day === today ? "bg-stone-50" : ""}`}>
                  <td className="py-1.5 pr-2 text-stone-500">{fmt(m.day, { weekday: "short" })}</td>
                  <td className="max-w-[72px] truncate py-1.5 pr-2 text-stone-700" title={m.breakfast ?? ""}>{m.breakfast ?? <Dash />}</td>
                  <td className="max-w-[72px] truncate py-1.5 pr-2 text-stone-700" title={m.lunch ?? ""}>{m.lunch ?? <Dash />}</td>
                  <td className="max-w-[72px] truncate py-1.5 pr-2 text-stone-700" title={m.dinner ?? ""}>{m.dinner ?? <Dash />}</td>
                  <td className="py-1.5 text-right tabular-nums text-stone-700">
                    <span className="inline-flex items-center gap-1">
                      {m.calories ? m.calories.toLocaleString() : <Dash />}
                      {!empty && <ActionButton action={clearMeal} fields={{ day: m.day }} title={`Clear ${fmt(m.day, { weekday: "long" })}`} className="row-action">×</ActionButton>}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {avg && <p className="mt-2 text-[11px] text-stone-500">Average: {avg.toLocaleString()} kcal/day</p>}
      <AddDisclosure label="New meal entry"><MealForm /></AddDisclosure>
    </Card>
  );
}
const Dash = () => <span className="text-stone-300">–</span>;

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });

function Change({ cur, prev, goodWhenUp = true }: { cur: number; prev: number; goodWhenUp?: boolean }) {
  if (!prev) return <span className="text-[10.5px] text-stone-400">this month</span>;
  const pct = Math.round(((cur - prev) / Math.abs(prev)) * 100);
  const up = pct >= 0;
  if (Math.abs(pct) > 500) return <span className="text-[10.5px] text-stone-400">vs {money(prev)} last month</span>;
  const good = up === goodWhenUp;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <span className={`inline-flex items-center text-[10.5px] font-medium ${good ? "text-emerald-700" : "text-red-600"}`} title="vs last month">
      <Icon className="h-3 w-3" />{up ? "+" : ""}{pct}%
    </span>
  );
}

export function Finance({ f, budgets, pay, debts }: { f: Awaited<ReturnType<typeof import("@/lib/data").getFinance>>; budgets: Budget[]; pay: PaySchedule; debts: Debt[] }) {
  return (
    <Card id="finance" title="Finance" icon={Wallet} right={<Pill>This month</Pill>}>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Total Income", v: f.income, prev: f.prevIncome, up: true },
          { label: "Total Expenses", v: f.expense, prev: f.prevExpense, up: false },
          { label: "Savings", v: f.savings, prev: f.prevSavings, up: true },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-stone-200/80 p-2.5">
            <p className="text-[10.5px] text-stone-500">{s.label}</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-stone-800">{money(s.v)}</p>
            <Change cur={s.v} prev={s.prev} goodWhenUp={s.up} />
          </div>
        ))}
      </div>
      <h3 className="mb-1.5 mt-4 text-[12px] font-semibold text-stone-700">Budgets <span className="font-normal text-stone-400">· this month</span></h3>
      {budgets.length === 0 && <p className="text-[11.5px] text-stone-400">Set a monthly limit for a category, like Food or Shopping.</p>}
      <ul className="space-y-2">
        {budgets.map((b) => {
          const pct = Math.min(100, (b.spent / b.limit) * 100);
          const over = b.spent > b.limit;
          const near = !over && b.spent >= b.limit * 0.8;
          return (
            <li key={b.category} className="group/row">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="truncate text-stone-600">{b.category}</span>
                <span className="flex items-center gap-1 tabular-nums">
                  <span className={over ? "font-semibold text-red-600" : near ? "text-amber-700" : "text-stone-500"}>
                    {money(b.spent)} / {money(b.limit)}{over ? ` · ${money(b.spent - b.limit)} over` : ""}
                  </span>
                  <ActionButton action={deleteBudget} fields={{ category: b.category }} title={`Remove the ${b.category} budget`} className="row-action">×</ActionButton>
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-label={`${b.category} budget`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                <div className={`h-full rounded-full ${over ? "bg-red-500" : near ? "bg-amber-500" : "bg-[var(--accent)]"}`} style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <AddDisclosure label="Set a budget">
        <ResettingForm action={saveBudget} className="flex flex-wrap gap-2">
          <input name="category" list="txn-categories" placeholder="Category" className="input min-w-[110px] flex-1" required maxLength={60} />
          <input name="limit" inputMode="decimal" placeholder="Monthly limit ($)" className="input w-36" required pattern="\$?[0-9,]+(\.[0-9]{1,2})?" />
          <SubmitButton>Save</SubmitButton>
        </ResettingForm>
      </AddDisclosure>

      <Paychecks pay={pay} />
      <Debts debts={debts} />

      <h3 className="mb-1 mt-4 text-[12px] font-semibold text-stone-700">Recent Transactions</h3>
      {f.recent.length === 0 ? (
        <p className="text-[11.5px] text-stone-400">No transactions yet.</p>
      ) : (
        <table className="w-full text-[11.5px]">
          <thead>
            <tr className="text-left"><th className="th">Date</th><th className="th">Type</th><th className="th">Category</th><th className="th text-right">Amount</th></tr>
          </thead>
          <tbody>
            {f.recent.map((t: Txn) => (
              <tr key={t.id} className="group/row border-t border-stone-50" title={t.description ?? undefined}>
                <td className="py-1.5 text-stone-500">{fmt(t.day, { month: "short", day: "numeric" })}</td>
                <td className="py-1.5">
                  <span className={`chip ${t.kind === "income" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                    {t.kind === "income" ? "Income" : "Expense"}
                  </span>
                </td>
                <td className="max-w-[90px] truncate py-1.5 text-stone-600">{t.category}</td>
                <td className={`py-1.5 text-right tabular-nums font-medium ${t.kind === "income" ? "text-emerald-700" : "text-red-600"}`}>
                  <span className="inline-flex items-center gap-1">
                    {t.kind === "income" ? "+" : "−"}{money(t.amount)}
                    <DeleteButton action={deleteTransaction} id={t.id} label={`${t.category} ${money(t.amount)}`} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <AddDisclosure label="New transaction"><AddTransactionForm /></AddDisclosure>
    </Card>
  );
}

function TaskList({ title, tasks, today }: { title: string; tasks: Task[]; today: string }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-1.5 text-[12px] font-semibold text-stone-700">{title}</h3>
      {tasks.length === 0 && <p className="text-[11.5px] text-stone-400">All clear.</p>}
      <ul className="space-y-1">
        {tasks.map((t) => (
          <li key={t.id} className="group/row flex items-start gap-2">
            <CheckBox action={toggleTask} id={t.id} done={t.done} label={t.title} round />
            <span className={`min-w-0 flex-1 break-words text-[12px] leading-snug ${t.done ? "text-stone-400 line-through" : "text-stone-600"}`}>{t.title}</span>
            {t.due_date && !t.done && (
              <span className={`shrink-0 text-[10px] ${t.due_date < today ? "font-medium text-red-600" : t.due_date === today ? "text-amber-700" : "text-stone-400"}`}>
                {t.due_date < today ? "overdue" : t.due_date === today ? "today" : fmt(t.due_date, { month: "short", day: "numeric" })}
              </span>
            )}
            <DeleteButton action={deleteTask} id={t.id} label={t.title} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WorkBusiness({ tasks, today }: { tasks: Task[]; today: string }) {
  return (
    <Card title="Work & Business" icon={Briefcase} right={<Pill>Open</Pill>}>
      <div className="grid grid-cols-2 gap-4">
        <TaskList title="Work Tasks" tasks={tasks.filter((t) => t.list !== "research")} today={today} />
        <TaskList title="Research / Knowledge" tasks={tasks.filter((t) => t.list === "research")} today={today} />
      </div>
      <AddDisclosure label="New task"><AddTaskForm /></AddDisclosure>
    </Card>
  );
}

export function NotesResources({ notes }: { notes: Note[] }) {
  const links = notes.filter((n) => n.url);
  const plain = notes.filter((n) => !n.url);
  return (
    <Card id="notes" title="Notes & Resources" icon={Library}>
      {links.length > 0 && (
        <>
          <h3 className="mb-1.5 text-[12px] font-semibold text-stone-700">Quick Links</h3>
          <ul className="mb-3 space-y-1">
            {links.map((n) => (
              <li key={n.id} className="group/row flex items-center gap-2 text-[12px]">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                <a href={n.url!} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-stone-600 underline-offset-2 hover:underline">{n.body}</a>
                <DeleteButton action={deleteNote} id={n.id} label={n.body} />
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="space-y-1.5">
        {plain.map((n) => (
          <li key={n.id} className={`group/row rounded-lg border px-2.5 py-2 text-[12px] ${n.pinned ? "border-amber-200 bg-amber-50/60" : "border-stone-200/80"}`}>
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-stone-700">{n.body}</p>
              <ActionButton action={togglePinNote} fields={{ id: n.id }} title={n.pinned ? "Unpin note" : "Pin note"} className={`row-action ${n.pinned ? "text-amber-600 opacity-100" : ""}`}>
                <Pin className="h-3.5 w-3.5" />
              </ActionButton>
              <DeleteButton action={deleteNote} id={n.id} label={n.body.slice(0, 30)} />
            </div>
          </li>
        ))}
      </ul>
      {notes.length === 0 && <p className="text-[11.5px] text-stone-400">Save notes, templates, courses and useful links here.</p>}
      <AddDisclosure label="New note or link"><AddNoteForm /></AddDisclosure>
    </Card>
  );
}
