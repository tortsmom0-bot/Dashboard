import { ShoppingBasket, ListPlus, Utensils, Check } from "lucide-react";
import {
  addMealPrep, addShoppingItem, clearBoughtItems, deleteMealPrep, deleteShoppingItem, eatMealPrep, mealToShopping, toggleShoppingItem,
} from "@/app/actions";
import type { MealPrep as Prep, ShoppingItem } from "@/lib/data";
import { addDays, fmt } from "@/lib/dates";
import { ResettingForm } from "../ResettingForm";
import { SubmitButton } from "../SubmitButton";
import { ActionButton, AddDisclosure, Card, CheckBox, DeleteButton } from "../ui";

const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" } as const;

export function AddMealPrepForm({ today }: { today: string }) {
  return (
    <ResettingForm action={addMealPrep} className="space-y-2">
      <input name="meal" placeholder="Meal, e.g. Chicken + Rice" className="input" required maxLength={100} />
      <div className="flex gap-2">
        <input name="day" type="date" defaultValue={addDays(today, 1)} min={today} className="input" aria-label="Day" required />
        <select name="slot" defaultValue="dinner" className="input" aria-label="Meal">
          {Object.entries(SLOT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <textarea name="ingredients" rows={2} placeholder="Ingredients, separated by commas (optional)" className="input resize-y" maxLength={1000} />
      <label className="flex items-center gap-2 text-[12px] text-stone-600">
        <input type="checkbox" name="to_shopping" defaultChecked className="accent-[var(--accent)]" /> Add ingredients to my shopping list
      </label>
      <div className="flex justify-end"><SubmitButton>Add</SubmitButton></div>
    </ResettingForm>
  );
}

export function AddShoppingForm() {
  return (
    <ResettingForm action={addShoppingItem} className="flex gap-2">
      <input name="name" placeholder="Add items (comma-separated)" className="input" required maxLength={1000} />
      <SubmitButton>Add</SubmitButton>
    </ResettingForm>
  );
}

export function MealPrepShopping({ prep, items, today }: { prep: Prep[]; items: ShoppingItem[]; today: string }) {
  const byDay = new Map<string, Prep[]>();
  for (const p of prep) byDay.set(p.day, [...(byDay.get(p.day) ?? []), p]);
  const open = items.filter((i) => !i.done).length;
  const bought = items.length - open;

  return (
    <Card id="mealprep" title="Meal Prep & Shopping" icon={ShoppingBasket}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-stone-700"><Utensils className="h-3.5 w-3.5" /> Meal prep · next 7 days</h3>
          {prep.length === 0 && <p className="text-[11.5px] text-stone-400">Plan a few meals ahead. Their ingredients can go straight onto your list.</p>}
          <div className="space-y-2">
            {[...byDay.entries()].map(([day, meals]) => (
              <div key={day}>
                <p className={`text-[11px] ${day === today ? "font-semibold text-stone-700" : "text-stone-400"}`}>
                  {day === today ? "Today" : fmt(day, { weekday: "long", month: "short", day: "numeric" })}
                </p>
                <ul className="space-y-1">
                  {meals.map((m) => (
                    <li key={m.id} className="group/row flex items-start gap-2 text-[12px]" title={m.ingredients ?? undefined}>
                      <span className="w-14 shrink-0 pt-px text-[10.5px] uppercase tracking-wide text-stone-400">{SLOT_LABEL[m.slot]}</span>
                      <span className={`min-w-0 flex-1 break-words ${m.eaten ? "text-stone-400 line-through" : "text-stone-700"}`}>{m.meal}</span>
                      {day <= today && m.slot !== "snack" && (
                        <ActionButton action={eatMealPrep} fields={{ id: m.id }} title={m.eaten ? `Undo "ate ${m.meal}"` : `I ate ${m.meal} (log it in Food & Nutrition)`}
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10.5px] ${m.eaten ? "border-[var(--accent)] text-[var(--accent)]" : "border-stone-200 text-stone-500 hover:border-stone-400"}`}>
                          <Check className="h-3 w-3" /> {m.eaten ? "Eaten" : "Ate this"}
                        </ActionButton>
                      )}
                      {m.ingredients && (
                        <ActionButton action={mealToShopping} fields={{ id: m.id }} title={`Add ingredients for ${m.meal} to the shopping list`} className="row-action hover:text-stone-700">
                          <ListPlus className="h-3.5 w-3.5" />
                        </ActionButton>
                      )}
                      <DeleteButton action={deleteMealPrep} id={m.id} label={m.meal} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <AddDisclosure label="Plan a meal"><AddMealPrepForm today={today} /></AddDisclosure>
        </div>

        <div className="min-w-0">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-stone-700">
            <ShoppingBasket className="h-3.5 w-3.5" /> Shopping list {open > 0 && <span className="font-normal text-stone-400">· {open} to buy</span>}
          </h3>
          {items.length === 0 && <p className="text-[11.5px] text-stone-400">Your list is empty.</p>}
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.id} className="group/row flex items-center gap-2 text-[12px]">
                <CheckBox action={toggleShoppingItem} id={i.id} done={i.done} label={i.name} round />
                <span className={`min-w-0 flex-1 truncate ${i.done ? "text-stone-400 line-through" : "text-stone-700"}`}>{i.name}</span>
                {i.source && <span className="max-w-[90px] shrink-0 truncate text-[10.5px] text-stone-400" title={`For ${i.source}`}>{i.source}</span>}
                <DeleteButton action={deleteShoppingItem} id={i.id} label={i.name} />
              </li>
            ))}
          </ul>
          <div className="mt-2"><AddShoppingForm /></div>
          {bought > 0 && (
            <form action={clearBoughtItems} className="mt-2">
              <SubmitButton className="btn-ghost">Clear {bought} bought item{bought === 1 ? "" : "s"}</SubmitButton>
            </form>
          )}
        </div>
      </div>
    </Card>
  );
}
