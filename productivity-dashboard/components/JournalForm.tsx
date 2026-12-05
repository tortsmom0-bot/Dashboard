"use client";

import { useState, useTransition } from "react";
import { saveJournal } from "@/app/actions";

/** Journal box that keeps its text after saving and shows a quiet "Saved" note. */
export function JournalForm({ day, prompt, body, rows = 5 }: { day: string; prompt: string; body: string; rows?: number }) {
  const [text, setText] = useState(body);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [, start] = useTransition();
  const dirty = text !== body && saved !== "saved";

  const save = (fd: FormData) => {
    setSaved("saving");
    start(async () => {
      await saveJournal(fd);
      setSaved("saved");
    });
  };

  return (
    <form action={save} className="space-y-2">
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="prompt" value={prompt} />
      <textarea
        name="body"
        rows={rows}
        value={text}
        onChange={(e) => { setText(e.target.value); setSaved("idle"); }}
        placeholder="Write a few lines…"
        className="input resize-y leading-relaxed"
        maxLength={20000}
        aria-label={`Journal entry: ${prompt}`}
      />
      <div className="flex items-center justify-end gap-3">
        <span className="text-[11.5px] text-stone-400" role="status">
          {saved === "saving" ? "Saving…" : saved === "saved" ? "Saved ✓" : dirty ? "Not saved yet" : ""}
        </span>
        <button className="btn" disabled={saved === "saving"}>Save</button>
      </div>
    </form>
  );
}
