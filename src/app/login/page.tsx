import { login } from "../actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto mt-24 max-w-sm rounded-xl border border-line bg-surface p-6">
      <h1 className="text-lg font-semibold tracking-tight">Morningstar</h1>
      <p className="mt-1 text-sm text-muted">Enter your password to continue.</p>
      {error && <p role="alert" className="mt-3 text-sm text-neg">{error}</p>}
      <form action={login} className="mt-4 flex flex-col gap-3">
        <input name="password" type="password" autoComplete="current-password" autoFocus required className="field" aria-label="Password" />
        <button className="btn">Sign in</button>
      </form>
    </div>
  );
}
