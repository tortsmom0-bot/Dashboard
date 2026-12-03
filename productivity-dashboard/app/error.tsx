"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-md space-y-3">
        <h1 className="font-semibold">Something went wrong</h1>
        <p className="text-sm text-zinc-500">
          {error.message.includes("DATABASE_URL")
            ? "DATABASE_URL is not configured. Connect a Neon database and run the migration (see README)."
            : "The dashboard couldn't load. Check the database connection and that the migration has run."}
        </p>
        <button className="btn" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
