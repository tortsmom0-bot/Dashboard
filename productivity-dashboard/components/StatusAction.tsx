"use client";

import { useFormState, useFormStatus } from "react-dom";

function Btn({ label, pendingLabel, className }: { label: string; pendingLabel: string; className: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? pendingLabel : label}</button>;
}

/** A button that runs a server action and shows the message it returns. */
export function StatusAction({
  action, label, pendingLabel = "Working…", className = "btn",
}: {
  action: () => Promise<string>; label: string; pendingLabel?: string; className?: string;
}) {
  const [msg, formAction] = useFormState<string | null>(async () => action(), null);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <Btn label={label} pendingLabel={pendingLabel} className={className} />
      {msg && <p className="text-[12px] text-stone-600" role="status">{msg}</p>}
    </form>
  );
}
