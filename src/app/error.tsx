"use client";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-neg/40 bg-neg/10 p-6">
      <h1 className="text-lg font-semibold text-neg">Something went wrong</h1>
      <p className="mt-2 text-sm">{error.message}</p>
      <button onClick={reset} className="btn-ghost mt-4">Try again</button>
    </div>
  );
}
