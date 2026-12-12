"use client";

import { useEffect, useRef, useState } from "react";

const COLORS = ["var(--accent)", "#10b981", "#f59e0b", "#ef4444", "#a855f7", "#ec4899", "#38bdf8"];

function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50";
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();
  ctx.scale(dpr, dpr);

  const W = window.innerWidth;
  const H = window.innerHeight;
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#5f8a6c";
  const palette = COLORS.map((c) => (c.startsWith("var(") ? accent : c));
  const pieces = Array.from({ length: 140 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 14 - 4,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 4,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: palette[Math.floor(Math.random() * palette.length)],
  }));

  const start = performance.now();
  const frame = (t: number) => {
    const elapsed = t - start;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.max(0, 1 - elapsed / 2200);
    for (const p of pieces) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (elapsed < 2200) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

type Goals = { planCleared: boolean; habitsComplete: boolean; waterHit: boolean };

const MESSAGES: Record<keyof Goals, string> = {
  planCleared: "Today's plan is done 🎉",
  habitsComplete: "All habits done today 🔥",
  waterHit: "Water goal hit 💧",
};

/**
 * Fires confetti and a toast when a goal flips from not-done to done while the page is open.
 * Reloading the page with goals already done does not celebrate again.
 */
export function Celebrate(goals: Goals) {
  const { planCleared, habitsComplete, waterHit } = goals;
  const prev = useRef<Goals>({ planCleared, habitsComplete, waterHit });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const was = prev.current;
    const now = { planCleared, habitsComplete, waterHit };
    prev.current = now;
    const fresh = (Object.keys(now) as (keyof Goals)[]).filter((k) => now[k] && !was[k]);
    if (fresh.length === 0) return;

    const msg = planCleared && habitsComplete && waterHit ? "Clean sweep! Everything done today 🎉" : MESSAGES[fresh[0]];
    setToast(msg);
    // Water alone gets the toast only; the big moments get confetti too.
    if (fresh.some((k) => k !== "waterHit") || (planCleared && habitsComplete && waterHit)) confetti();
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [planCleared, habitsComplete, waterHit]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {toast && (
        <div className="toast-in rounded-full bg-stone-800 px-5 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
