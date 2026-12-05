"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Timer } from "lucide-react";
import { logFocusSession } from "@/app/actions";

type State =
  | { status: "idle"; durationMin: number }
  | { status: "running"; durationMin: number; endsAt: number }
  | { status: "paused"; durationMin: number; remainingMs: number };

const STORAGE_KEY = "pd-focus-timer";
const PRESETS = [15, 25, 50];

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function FocusTimer() {
  const [state, setState] = useState<State>({ status: "idle", durationMin: 25 });
  const [label, setLabel] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const loaded = useRef(false);

  // Restore a running timer across reloads (the end time is absolute, so it stays accurate).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved?.state) setState(saved.state);
      if (saved?.label) setLabel(saved.label);
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (loaded.current) localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, label }));
  }, [state, label]);

  const remaining =
    state.status === "running" ? state.endsAt - now : state.status === "paused" ? state.remainingMs : state.durationMin * 60_000;
  const elapsedMin = Math.floor((state.durationMin * 60_000 - remaining) / 60_000);

  const save = useCallback(
    (minutes: number) => {
      startTransition(async () => {
        await logFocusSession(minutes, label);
        setMessage(`Logged ${minutes} min${label ? ` · ${label}` : ""}`);
        setState((s) => ({ status: "idle", durationMin: s.durationMin }));
      });
    },
    [label],
  );

  useEffect(() => {
    if (state.status !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [state.status]);

  // Completion: log the full session once.
  useEffect(() => {
    if (state.status === "running" && remaining <= 0 && !pending) {
      setState({ status: "paused", durationMin: state.durationMin, remainingMs: 0 });
      save(state.durationMin);
      try {
        if ("Notification" in window && Notification.permission === "granted") new Notification("Focus session complete");
      } catch {}
    }
  }, [remaining, state, pending, save]);

  useEffect(() => {
    document.title = state.status === "running" ? `${fmt(remaining)} · Focus` : "Productivity Dashboard";
  }, [remaining, state.status]);

  const start = () => {
    setMessage(null);
    setNow(Date.now());
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
    setState((s) => ({
      status: "running",
      durationMin: s.durationMin,
      endsAt: Date.now() + (s.status === "paused" ? s.remainingMs : s.durationMin * 60_000),
    }));
  };
  const pause = () =>
    setState((s) => (s.status === "running" ? { status: "paused", durationMin: s.durationMin, remainingMs: s.endsAt - Date.now() } : s));
  const reset = () => setState((s) => ({ status: "idle", durationMin: s.durationMin }));

  const progress = 1 - remaining / (state.durationMin * 60_000);

  return (
    <section className="card">
      <header className="mb-3 flex items-center gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-stone-800">
          <Timer className="h-[18px] w-[18px] text-stone-700" strokeWidth={1.8} aria-hidden /> Focus timer
        </h2>
      </header>

      <div className="mb-4 flex gap-2" role="group" aria-label="Session length">
        {PRESETS.map((m) => (
          <button
            key={m}
            disabled={state.status !== "idle"}
            onClick={() => setState({ status: "idle", durationMin: m })}
            className={`rounded-lg border px-3 py-1 text-[13px] ${
              state.durationMin === m ? "border-stone-800 font-medium text-stone-900" : "border-stone-200 text-stone-600 hover:bg-stone-50"
            } disabled:opacity-60`}
          >
            {m}m
          </button>
        ))}
      </div>

      <p className="text-center font-serif text-6xl tabular-nums tracking-tight text-stone-800" aria-live="off">
        {fmt(remaining)}
      </p>
      <div className="my-4 h-1.5 overflow-hidden rounded-full bg-stone-100">
        <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
      </div>

      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="What are you working on? (optional)"
        className="input mb-3"
        maxLength={200}
      />

      <div className="flex flex-wrap gap-2">
        {state.status === "running" ? (
          <button className="btn flex-1" onClick={pause}>Pause</button>
        ) : (
          <button className="btn flex-1" onClick={start} disabled={pending || (state.status === "paused" && remaining <= 0)}>
            {state.status === "paused" ? "Resume" : "Start"}
          </button>
        )}
        {state.status !== "idle" && (
          <>
            {elapsedMin >= 1 && remaining > 0 && (
              <button className="btn" onClick={() => save(elapsedMin)} disabled={pending}>
                Finish &amp; log {elapsedMin}m
              </button>
            )}
            <button className="btn-ghost border border-stone-200 px-3 text-[13px]" onClick={reset}>
              Reset
            </button>
          </>
        )}
      </div>
      {message && <p className="mt-3 text-[13px] text-emerald-700">{message}</p>}
    </section>
  );
}
