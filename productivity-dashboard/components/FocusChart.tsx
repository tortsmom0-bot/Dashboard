"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import type { FocusDay } from "@/lib/data";

const W = 320;
const H = 140;
const PAD = { top: 12, right: 4, bottom: 22, left: 28 };

function niceMax(v: number) {
  if (v <= 30) return 30;
  const step = v <= 120 ? 30 : v <= 300 ? 60 : 120;
  return Math.ceil(v / step) * step;
}

function dayLabel(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

export function FocusChart({ data }: { data: FocusDay[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.minutes)));
  const total = data.reduce((s, d) => s + d.minutes, 0);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / data.length;
  const barW = Math.min(28, slot - 8);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];

  return (
    <section className="card">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-stone-800">
          <BarChart3 className="h-[18px] w-[18px] text-stone-700" strokeWidth={1.8} aria-hidden /> Focus minutes · last 7 days
        </h2>
        <span className="shrink-0 text-[12px] tabular-nums text-stone-500">{Math.round((total / 60) * 10) / 10} h total</span>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Focus minutes per day, ${total} minutes total`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-stone-200" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-stone-400 text-[9px] tabular-nums">
                {t}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const h = Math.max(0, y(0) - y(d.minutes));
            const r = Math.min(4, h);
            const x = cx - barW / 2;
            const top = y(0) - h;
            // Rounded top corners only; flat on the baseline.
            const path = h > 0
              ? `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${y(0)} Z`
              : "";
            return (
              <g key={d.day}>
                {path && <path d={path} fill="var(--series-1)" opacity={hover === null || hover === i ? 1 : 0.55} />}
                <text x={cx} y={H - 6} textAnchor="middle" className={`text-[9px] ${i === data.length - 1 ? "fill-stone-800 font-semibold" : "fill-stone-400"}`}>
                  {i === data.length - 1 ? "Today" : dayLabel(d.day)}
                </text>
                {/* Hit target: the whole column, larger than the bar */}
                <rect
                  x={PAD.left + slot * i}
                  y={PAD.top}
                  width={slot}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md border border-stone-200 bg-white px-2 py-1 text-xs shadow-md"
            style={{
              left: `${((PAD.left + slot * hover + slot / 2) / W) * 100}%`,
              top: `${(Math.min(y(data[hover].minutes), y(0) - 4) / H) * 100}%`,
            }}
          >
            <div className="text-stone-500">{new Date(`${data[hover].day}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</div>
            <div className="font-semibold tabular-nums">{data[hover].minutes} min</div>
          </div>
        )}
      </div>
      <table className="sr-only">
        <caption>Focus minutes per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}><th>{d.day}</th><td>{d.minutes}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
