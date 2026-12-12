import type { Area } from "@/lib/data";
import { AreaIcon } from "@/lib/icons";
import type { LucideIcon } from "lucide-react";
import { Check, Plus, X } from "lucide-react";
import { SubmitButton } from "./SubmitButton";

export function Card({
  title, icon: Icon, right, children, id, className = "",
}: {
  title: string; icon?: LucideIcon; right?: React.ReactNode; children: React.ReactNode; id?: string; className?: string;
}) {
  return (
    <section id={id} className={`card scroll-mt-6 ${className}`}>
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-stone-800">
          {Icon && <Icon className="h-[18px] w-[18px] text-stone-700" strokeWidth={1.8} aria-hidden />}
          {title}
        </h2>
        {right}
      </header>
      {children}
    </section>
  );
}

export function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md border border-stone-200 px-2 py-0.5 text-[11px] text-stone-500">{children}</span>;
}

export function AreaChip({ area, label }: { area?: Area; label?: string }) {
  if (!area) return label ? <span className="chip bg-stone-100 text-stone-500">{label}</span> : null;
  return (
    <span className="chip" style={{ background: `${area.color}22`, color: shade(area.color) }}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: area.color }} />
      <span className="truncate">{label ?? area.name}</span>
    </span>
  );
}

/** Darken a hex color so tinted text stays readable on its pale chip. */
export function shade(hex: string, f = 0.55) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * f).toString(16).padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

export function AreaBadgeIcon({ area, size = "md" }: { area?: Area; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-5 w-5" : "h-9 w-9";
  const ico = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";
  if (!area) return <span className={`${box} inline-block rounded-md bg-stone-100`} />;
  return (
    <span className={`${box} inline-flex shrink-0 items-center justify-center rounded-md`} style={{ background: `${area.color}1f` }}>
      <AreaIcon icon={area.icon} className={ico} color={shade(area.color, 0.75)} />
    </span>
  );
}

export function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

/** A one-click form: hidden fields + a submit button. */
export function ActionButton({
  action, fields, title, className, children,
}: {
  action: (fd: FormData) => Promise<void>;
  fields: Record<string, string | number>;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} className="contents">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <SubmitButton title={title} className={className}>{children}</SubmitButton>
    </form>
  );
}

export function CheckBox({ action, id, done, label, round = false }: {
  action: (fd: FormData) => Promise<void>; id: number; done: boolean; label: string; round?: boolean;
}) {
  return (
    <ActionButton
      action={action}
      fields={{ id }}
      title={done ? `Mark "${label}" as not done` : `Mark "${label}" as done`}
      className={`flex h-4 w-4 shrink-0 items-center justify-center border transition ${round ? "rounded-full" : "rounded"} ${
        done ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-stone-300 bg-white hover:border-[var(--accent)]"
      }`}
    >
      {done && <Check className="check-pop h-3 w-3" strokeWidth={3} />}
    </ActionButton>
  );
}

export function DeleteButton({ action, id, label }: { action: (fd: FormData) => Promise<void>; id: number; label: string }) {
  return (
    <ActionButton action={action} fields={{ id }} title={`Delete "${label}"`} className="row-action">
      <X className="h-3.5 w-3.5" />
    </ActionButton>
  );
}

/** "+ New …" link that reveals an inline form. */
export function AddDisclosure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group mt-2">
      <summary className="flex cursor-pointer list-none items-center gap-1 text-xs text-stone-400 hover:text-stone-700 [&::-webkit-details-marker]:hidden">
        <Plus className="h-3.5 w-3.5" /> {label}
      </summary>
      <div className="mt-2 rounded-lg border border-stone-200 bg-stone-50/60 p-3">{children}</div>
    </details>
  );
}

export function AreaSelect({ areas, name = "area_id", defaultValue }: { areas: Area[]; name?: string; defaultValue?: number }) {
  return (
    <select name={name} className="input" defaultValue={defaultValue ?? ""} aria-label="Life area">
      <option value="">No area</option>
      {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
}
