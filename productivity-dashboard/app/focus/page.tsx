import { Shell } from "@/components/Shell";
import { FocusChart } from "@/components/FocusChart";
import { FocusTimer } from "@/components/FocusTimer";
import { getFocusByDay } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function FocusPage() {
  const focus = await getFocusByDay(7);
  return (
    <Shell>
    <div className="grid max-w-4xl gap-4 md:grid-cols-2">
      <FocusTimer />
      <FocusChart data={focus} />
    </div>
    </Shell>
  );
}
