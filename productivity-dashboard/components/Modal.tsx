"use client";

import { useRef } from "react";
import { X } from "lucide-react";

/** A button that opens a dialog. The dialog closes itself when its form is submitted. */
export function Modal({ trigger, title, children, triggerClassName }: {
  trigger: React.ReactNode; title: string; children: React.ReactNode; triggerClassName?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => ref.current?.showModal()}>{trigger}</button>
      <dialog
        ref={ref}
        className="w-[min(92vw,420px)] rounded-2xl border border-stone-200 bg-white p-0 shadow-xl backdrop:bg-stone-900/30"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        onSubmit={() => setTimeout(() => ref.current?.close(), 50)}
      >
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-serif text-lg text-stone-800">{title}</h3>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="row-action opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
