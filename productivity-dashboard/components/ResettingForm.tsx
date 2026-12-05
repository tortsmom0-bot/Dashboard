"use client";

import { useRef } from "react";

/** A <form> that runs a server action and clears its inputs afterwards. */
export function ResettingForm({
  action,
  className,
  children,
  closeOnDone = false,
}: {
  action: (fd: FormData) => Promise<void>;
  className?: string;
  children: React.ReactNode;
  /** Close the surrounding <details> once saved. */
  closeOnDone?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className={className}
      action={async (fd) => {
        await action(fd);
        ref.current?.reset();
        if (closeOnDone) ref.current?.closest("details")?.removeAttribute("open");
      }}
    >
      {children}
    </form>
  );
}
