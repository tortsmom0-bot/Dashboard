import { addDebt, deleteDebt, updateDebtBalance } from "@/app/actions";
import type { Debt } from "@/lib/data";
import { ResettingForm } from "../ResettingForm";
import { SubmitButton } from "../SubmitButton";
import { ActionButton, AddDisclosure } from "../ui";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });
const AMOUNT = "\\$?[0-9,]+(\\.[0-9]{1,2})?";

/** Debt balances and payoff progress, shown inside the Finance card. */
export function Debts({ debts }: { debts: Debt[] }) {
  const total = debts.reduce((s, d) => s + d.balance, 0);
  const start = debts.reduce((s, d) => s + d.start, 0);
  const paid = start - total;
  return (
    <>
      <h3 className="mb-1.5 mt-4 text-[12px] font-semibold text-stone-700">
        Debt{" "}
        {debts.length > 0 && (
          <span className="font-normal text-stone-400">
            · {money(total)} owed{paid > 0 ? ` · ${money(paid)} paid off` : ""}
          </span>
        )}
      </h3>
      {debts.length === 0 && <p className="text-[11.5px] text-stone-400">Add a card, loan or anything you owe to track the balance.</p>}
      <ul className="space-y-2">
        {debts.map((d) => {
          const pct = d.start > 0 ? ((d.start - d.balance) / d.start) * 100 : 100;
          return (
            <li key={d.id} className="group/row">
              <details>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[11.5px] [&::-webkit-details-marker]:hidden">
                  <span className="truncate text-stone-600">
                    {d.name}
                    {d.minPayment !== null && <span className="text-stone-400"> · {money(d.minPayment)}/mo min</span>}
                  </span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <span className={d.balance === 0 ? "font-semibold text-emerald-700" : "font-medium text-stone-700"}>
                      {d.balance === 0 ? "Paid off" : money(d.balance)}
                    </span>
                  </span>
                </summary>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <form action={updateDebtBalance} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={d.id} />
                    <input name="balance" inputMode="decimal" placeholder="New balance ($)" aria-label={`New balance for ${d.name}`}
                      className="input w-36" required pattern={AMOUNT} />
                    <SubmitButton>Update</SubmitButton>
                  </form>
                  <ActionButton action={deleteDebt} fields={{ id: d.id }} title={`Remove ${d.name}`} className="text-[11px] text-stone-400 hover:text-red-600">
                    Remove
                  </ActionButton>
                </div>
              </details>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-label={`${d.name} paid off`}
                aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
              </div>
              {d.start > d.balance && <p className="mt-0.5 text-[10.5px] text-stone-400">{Math.round(pct)}% paid off of {money(d.start)}</p>}
            </li>
          );
        })}
      </ul>
      <AddDisclosure label="Add a debt">
        <ResettingForm action={addDebt} className="flex flex-wrap gap-2">
          <input name="name" placeholder="Name, like Visa or Car loan" className="input min-w-[140px] flex-1" required maxLength={60} />
          <input name="balance" inputMode="decimal" placeholder="Balance ($)" className="input w-32" required pattern={AMOUNT} />
          <input name="min_payment" inputMode="decimal" placeholder="Min payment (optional)" className="input w-40" pattern={AMOUNT} />
          <SubmitButton>Add</SubmitButton>
        </ResettingForm>
      </AddDisclosure>
    </>
  );
}
