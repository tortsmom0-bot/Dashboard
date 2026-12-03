"use client";

import { useFormState, useFormStatus } from "react-dom";
import { login } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn w-full" disabled={pending}>
      {pending ? "Checking…" : "Unlock"}
    </button>
  );
}

export default function LoginPage() {
  const [error, action] = useFormState(login, null);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={action} className="card w-full max-w-sm space-y-4">
        <h1 className="font-serif text-2xl text-stone-900">Life Planner &amp; Tracker</h1>
        <input name="password" type="password" placeholder="Password" className="input" autoFocus required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Submit />
      </form>
    </main>
  );
}
