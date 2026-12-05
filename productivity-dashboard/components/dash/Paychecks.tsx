import { savePaycheckAmount, savePaySchedule } from "@/app/actions";
import type { PaySchedule } from "@/lib/data";
import { fmt } from "@/lib/dates";
import { ResettingForm } from "../ResettingForm";
import { SubmitButton } from "../SubmitButton";
import { AddDisclosure } from "../ui";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });
const AMOUNT = "\\$?[0-9,]+(\\.[0-9]{1,2})?";

/** Upcoming paychecks, shown inside the Finance card. */
export function Paychecks({ pay }: { pay: PaySchedule }) {
  const total = pay.upcoming.reduce((s, p) => s + p.amount, 0);
  return (
    <>
      <h3 className="mb-1.5 mt-4 text-[12px] font-semibold text-stone-700">
        Upcoming Paychecks{" "}
        {pay.upcoming.length > 0 && <span className="font-normal text-stone-400">· {money(total)} over the next {pay.upcoming.length}</span>}
      </h3>
      {pay.upcoming.length === 0 ? (
        <p className="text-[11.5px] text-stone-400">Add your take-home pay and next payday to see what&apos;s coming.</p>
      ) : (
        <ul className="divide-y divide-stone-50 text-[11.5px]">
          {pay.upcoming.map((p) => (
            <li key={p.day} className="py-1">
              <details className="group/pay">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                  <span className="text-stone-600">{fmt(p.day, { weekday: "short", month: "short", day: "numeric" })}</span>
                  <span className="flex items-center gap-1.5 tabular-nums">
                    {p.edited && <span className="chip bg-amber-50 text-amber-700">Changed</span>}
                    <span className="font-medium text-emerald-700">{money(p.amount)}</span>
                  </span>
                </summary>
                <form action={savePaycheckAmount} className="mt-1.5 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="day" value={p.day} />
                  <input name="amount" inputMode="decimal" defaultValue={p.edited ? p.amount : ""} placeholder={`Amount (usual ${money(pay.amount ?? 0)})`}
                    aria-label={`Amount for ${p.day}`} className="input w-44" pattern={AMOUNT} />
                  <SubmitButton>Save</SubmitButton>
                  <span className="text-[10.5px] text-stone-400">Leave empty to use your usual amount.</span>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
      <AddDisclosure label={pay.upcoming.length ? "Change pay schedule" : "Set up paychecks"}>
        <ResettingForm action={savePaySchedule} className="flex flex-wrap gap-2" closeOnDone>
          <input name="amount" inputMode="decimal" placeholder="Take-home per check ($)" className="input w-44" required pattern={AMOUNT}
            defaultValue={pay.amount ?? undefined} aria-label="Take-home pay per check" />
          <input name="anchor" type="date" className="input" required defaultValue={pay.upcoming[0]?.day ?? pay.anchor ?? undefined} aria-label="Next payday" />
          <select name="every" className="input" defaultValue={pay.every} aria-label="How often you're paid">
            <option value="biweekly">Every 2 weeks</option>
            <option value="weekly">Every week</option>
          </select>
          <SubmitButton>Save</SubmitButton>
        </ResettingForm>
      </AddDisclosure>
    </>
  );
}
