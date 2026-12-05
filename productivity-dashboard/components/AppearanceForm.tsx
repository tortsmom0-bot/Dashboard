"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { saveAppearance } from "@/app/actions";
import { FONTS, PATTERNS, PRESETS, appearanceCss, type Appearance } from "@/lib/appearance";
import { SubmitButton } from "./SubmitButton";

/** Theme picker with live preview: changes apply to the page instantly and are kept when saved. */
export function AppearanceForm({ theme, current }: { theme: string; current: Appearance }) {
  const [preset, setPreset] = useState(theme);
  const [bg, setBg] = useState(current.bg);
  const [accent, setAccent] = useState(current.accent);
  const [pattern, setPattern] = useState(current.pattern);
  const [font, setFont] = useState(current.font);
  const [fade, setFade] = useState(current.fade);
  const [dark, setDark] = useState(current.dark ?? "off");

  useEffect(() => {
    (window as unknown as { __applyDark?: (m: string) => void }).__applyDark?.(dark);
  }, [dark]);

  useEffect(() => {
    const el = document.getElementById("appearance");
    if (el) el.innerHTML = appearanceCss({ bg, accent, pattern, font, fade, bgImage: current.bgImage });
  }, [bg, accent, pattern, font, fade, current.bgImage]);

  const choose = (key: string) => {
    const p = PRESETS.find((x) => x.key === key)!;
    setPreset(key); setBg(p.bg); setAccent(p.accent);
  };

  return (
    <form action={saveAppearance} className="space-y-4">
      <input type="hidden" name="theme" value={preset} />
      <fieldset>
        <legend className="mb-2 text-xs text-stone-500">Color theme</legend>
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => choose(p.key)}
              aria-pressed={preset === p.key}
              className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-[11.5px] text-stone-600 transition ${preset === p.key ? "border-stone-800" : "border-stone-200 hover:border-stone-400"}`}
            >
              <span className="relative flex h-8 w-full items-center justify-center rounded-md border border-stone-200" style={{ background: p.bg }}>
                <span className="h-4 w-4 rounded-full" style={{ background: p.accent }} />
                {preset === p.key && <Check className="absolute right-1 top-1 h-3 w-3 text-stone-700" strokeWidth={3} />}
              </span>
              {p.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-[12.5px] text-stone-600">
          <input type="color" name="bg_color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-stone-200" />
          Background color
        </label>
        <label className="flex items-center gap-2 text-[12.5px] text-stone-600">
          <input type="color" name="accent_color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-stone-200" />
          Accent color
        </label>
      </div>

      <fieldset>
        <legend className="mb-2 text-xs text-stone-500">Fonts</legend>
        <input type="hidden" name="font" value={font} />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {FONTS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFont(f.key)}
              aria-pressed={font === f.key}
              className={`rounded-lg border px-2 py-2 text-center transition ${font === f.key ? "border-stone-800" : "border-stone-200 hover:border-stone-400"}`}
            >
              <span className="block text-xl leading-tight text-stone-800" style={{ fontFamily: `var(${f.heading})`, fontWeight: f.weight }}>Aa</span>
              <span className="mt-0.5 block text-[11.5px] text-stone-500" style={{ fontFamily: `var(${f.body})` }}>{f.name}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-xs text-stone-500">Dark mode</legend>
        <div className="flex flex-wrap gap-2">
          {([["off", "Off"], ["on", "On"], ["auto", "Match my device"], ["evening", "Evenings (7 PM – 7 AM)"]] as const).map(([k, label]) => (
            <label key={k} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[12.5px] ${dark === k ? "border-stone-800 text-stone-900" : "border-stone-200 text-stone-600 hover:border-stone-400"}`}>
              <input type="radio" name="dark_mode" value={k} checked={dark === k} onChange={() => setDark(k)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={current.bgImage ? "opacity-50" : ""}>
        <legend className="mb-2 text-xs text-stone-500">Background pattern{current.bgImage ? " (hidden while a background photo is set)" : ""}</legend>
        <div className="flex flex-wrap gap-2">
          {PATTERNS.map((p) => (
            <label key={p.key} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[12.5px] ${pattern === p.key ? "border-stone-800 text-stone-900" : "border-stone-200 text-stone-600 hover:border-stone-400"}`}>
              <input type="radio" name="pattern" value={p.key} checked={pattern === p.key} onChange={() => setPattern(p.key)} className="sr-only" />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={`block ${current.bgImage ? "" : "hidden"}`}>
        <span className="mb-1 block text-xs text-stone-500">Soften background photo: {fade}%</span>
        <input type="range" name="bg_fade" min={0} max={90} step={5} value={fade} onChange={(e) => setFade(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
      </label>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-stone-400">You&apos;re seeing a preview. Save to keep it.</p>
        <SubmitButton>Save look</SubmitButton>
      </div>
    </form>
  );
}
