import { addNote, deleteNote, togglePinNote } from "@/app/actions";
import type { Note } from "@/lib/data";
import { TIME_ZONE } from "@/lib/dates";
import { ResettingForm } from "./ResettingForm";
import { SubmitButton } from "./SubmitButton";

export function Notes({ notes }: { notes: Note[] }) {
  return (
    <section className="card">
      <h2 className="card-title">Quick notes</h2>
      <ResettingForm action={addNote} className="mb-4 space-y-2">
        <textarea name="body" rows={3} placeholder="Jot something down…" className="input resize-y" required maxLength={5000} />
        <div className="flex justify-end">
          <SubmitButton>Save note</SubmitButton>
        </div>
      </ResettingForm>

      {notes.length === 0 && <p className="py-2 text-center text-sm text-zinc-500">No notes yet.</p>}
      <ul className="space-y-2">
        {notes.map((n) => (
          <li
            key={n.id}
            className={`group rounded-lg border p-3 text-sm ${
              n.pinned ? "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40" : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <p className="whitespace-pre-wrap break-words">{n.body}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <time dateTime={n.updated_at}>{new Date(n.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: TIME_ZONE })}</time>
              <div className="flex gap-1 opacity-60 transition group-hover:opacity-100">
                <form action={togglePinNote}>
                  <input type="hidden" name="id" value={n.id} />
                  <SubmitButton className="btn-ghost" title={n.pinned ? "Unpin note" : "Pin note"}>{n.pinned ? "Unpin" : "Pin"}</SubmitButton>
                </form>
                <form action={deleteNote}>
                  <input type="hidden" name="id" value={n.id} />
                  <SubmitButton className="btn-ghost" title="Delete note">Delete</SubmitButton>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
