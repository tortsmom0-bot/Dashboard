import {
  addEvent, addGoal, addHabit, addNote, addPlanItem, addTask, addTransaction, saveMeal,
} from "@/app/actions";
import type { Area } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { ResettingForm } from "./ResettingForm";
import { SubmitButton } from "./SubmitButton";
import { AreaSelect } from "./ui";

const Row = ({ children }: { children: React.ReactNode }) => <div className="flex gap-2">{children}</div>;
const Save = ({ label = "Add" }: { label?: string }) => (
  <div className="flex justify-end"><SubmitButton>{label}</SubmitButton></div>
);

export function AddTaskForm({ list = "work" }: { list?: string }) {
  return (
    <ResettingForm action={addTask} className="space-y-2">
      <input name="title" placeholder="Task" className="input" required maxLength={300} />
      <Row>
        <select name="list" defaultValue={list} className="input" aria-label="List">
          <option value="work">Work task</option>
          <option value="research">Research / Knowledge</option>
        </select>
        <input name="due_date" type="date" className="input" aria-label="Due date" />
      </Row>
      <Save />
    </ResettingForm>
  );
}

export function AddHabitForm({ areas }: { areas: Area[] }) {
  return (
    <ResettingForm action={addHabit} className="space-y-2">
      <input name="name" placeholder="Habit, e.g. Hydrate (2.5L+)" className="input" required maxLength={100} />
      <AreaSelect areas={areas} />
      <Save />
    </ResettingForm>
  );
}

export function AddGoalForm({ areas }: { areas: Area[] }) {
  return (
    <ResettingForm action={addGoal} className="space-y-2">
      <input name="title" placeholder="Goal" className="input" required maxLength={200} />
      <Row>
        <select name="horizon" className="input" aria-label="Time frame">
          <option value="short">Short term (1–3 months)</option>
          <option value="medium">Medium term (3–12 months)</option>
          <option value="long">Long term (1+ years)</option>
        </select>
        <AreaSelect areas={areas} />
      </Row>
      <Save />
    </ResettingForm>
  );
}

const CATEGORIES = ["Salary", "Freelance", "Client Payment", "Food", "Groceries", "Transport", "Utilities", "Rent", "Shopping", "Health", "Subscriptions", "Other"];

export function AddTransactionForm({ kind = "expense" }: { kind?: "income" | "expense" }) {
  return (
    <ResettingForm action={addTransaction} className="space-y-2">
      <Row>
        <select name="kind" defaultValue={kind} className="input" aria-label="Type">
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input name="amount" inputMode="decimal" placeholder="Amount ($)" className="input" required pattern="\$?[0-9,]+(\.[0-9]{1,2})?" />
      </Row>
      <Row>
        <input name="category" list="txn-categories" placeholder="Category" className="input" required maxLength={60} />
        <input name="day" type="date" defaultValue={todayISO()} className="input" aria-label="Date" />
      </Row>
      <datalist id="txn-categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
      <input name="description" placeholder="Note (optional)" className="input" maxLength={200} />
      <Save />
    </ResettingForm>
  );
}

export function AddNoteForm() {
  return (
    <ResettingForm action={addNote} className="space-y-2">
      <textarea name="body" rows={3} placeholder="Note, or the name of a link" className="input resize-y" required maxLength={5000} />
      <input name="url" placeholder="Link (optional), e.g. notion.so/templates" className="input" maxLength={2000} />
      <Save label="Save" />
    </ResettingForm>
  );
}

export function AddPlanForm({ areas, day }: { areas: Area[]; day?: string }) {
  return (
    <ResettingForm action={addPlanItem} className="space-y-2">
      <input name="title" placeholder="What, e.g. Deep work" className="input" required maxLength={200} />
      <Row>
        <input name="start_time" type="time" className="input" required aria-label="Start time" />
        <input name="end_time" type="time" className="input" aria-label="End time" />
      </Row>
      <Row>
        <AreaSelect areas={areas} />
        <input name="day" type="date" defaultValue={day ?? todayISO()} className="input" aria-label="Day" />
      </Row>
      <Save />
    </ResettingForm>
  );
}

export function AddEventForm({ areas }: { areas: Area[] }) {
  return (
    <ResettingForm action={addEvent} className="space-y-2">
      <input name="title" placeholder="Event, e.g. Gym" className="input" required maxLength={100} />
      <Row>
        <input name="day" type="date" defaultValue={todayISO()} className="input" required aria-label="Date" />
        <AreaSelect areas={areas} />
      </Row>
      <Save />
    </ResettingForm>
  );
}

export function MealForm() {
  return (
    <ResettingForm action={saveMeal} className="space-y-2">
      <Row>
        <input name="day" type="date" defaultValue={todayISO()} className="input" required aria-label="Day" />
        <input name="calories" type="number" min={0} max={20000} placeholder="Calories" className="input" />
      </Row>
      <input name="breakfast" placeholder="Breakfast" className="input" maxLength={100} />
      <input name="lunch" placeholder="Lunch" className="input" maxLength={100} />
      <input name="dinner" placeholder="Dinner" className="input" maxLength={100} />
      <p className="text-[11px] text-stone-400">Blank fields keep what&apos;s already saved for that day.</p>
      <Save label="Save" />
    </ResettingForm>
  );
}
