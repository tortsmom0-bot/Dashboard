import { BookHeart, Search } from "lucide-react";
import { JournalForm } from "@/components/JournalForm";
import { Shell } from "@/components/Shell";
import { Card } from "@/components/ui";
import { getJournal } from "@/lib/data";
import { addDays, fmt, todayISO } from "@/lib/dates";
import { promptFor } from "@/lib/prompts";

export const dynamic = "force-dynamic";

export default async function JournalPage({ searchParams }: { searchParams: { q?: string; edit?: string } }) {
  const today = todayISO();
  const q = (searchParams.q ?? "").slice(0, 100);
  const entries = await getJournal(200, q);
  // Writing for a past day (e.g. yesterday) is allowed; only up to a year back.
  const edit = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.edit ?? "") && searchParams.edit! <= today && searchParams.edit! >= addDays(today, -366)
    ? searchParams.edit! : today;
  const editing = entries.find((e) => e.day === edit) ?? (await getJournal(400)).find((e) => e.day === edit);

  return (
    <Shell>
      <div className="grid max-w-5xl gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card title={edit === today ? "Today's entry" : `Entry for ${fmt(edit, { weekday: "long", month: "short", day: "numeric" })}`} icon={BookHeart}>
          <p className="mb-2 font-serif text-[17px] italic leading-snug text-stone-700">{editing?.prompt ?? promptFor(edit)}</p>
          <JournalForm key={edit} day={edit} prompt={editing?.prompt ?? promptFor(edit)} body={editing?.body ?? ""} rows={10} />
          <form className="mt-3 flex items-center gap-2 text-[12px] text-stone-500">
            <label htmlFor="edit-day">Write for another day:</label>
            <input id="edit-day" name="edit" type="date" max={today} defaultValue={edit} className="input w-auto" />
            <button className="btn-ghost border border-stone-200">Open</button>
          </form>
        </Card>

        <Card title={q ? `Entries matching “${q}”` : "All entries"} right={<span className="text-[11px] text-stone-400">{entries.length}</span>}>
          <form className="mb-3 flex gap-2" role="search">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2 h-4 w-4 text-stone-400" aria-hidden />
              <input name="q" defaultValue={q} placeholder="Search your journal" className="input pl-8" aria-label="Search your journal" />
            </div>
            <button className="btn">Search</button>
          </form>
          {entries.length === 0 && <p className="text-[12.5px] text-stone-500">{q ? "No entries match." : "No entries yet. Today's prompt is waiting."}</p>}
          <ul className="space-y-4">
            {entries.map((e) => (
              <li key={e.day} className="border-b border-stone-100 pb-3 last:border-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[12px] font-semibold text-stone-700">{fmt(e.day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
                  <a href={`/journal?edit=${e.day}`} className="text-[11px] text-stone-400 hover:text-stone-700">Edit</a>
                </div>
                <p className="mb-1 text-[11.5px] italic text-stone-500">{e.prompt}</p>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-stone-700">{e.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Shell>
  );
}
