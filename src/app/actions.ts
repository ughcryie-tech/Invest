"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { all, run } from "@/lib/db";
import { getProvider } from "@/lib/providers";
import { computePortfolio, type Tx, type TxType } from "@/lib/portfolio";

const back = (path: string, error?: string): never => {
  const sep = path.includes("?") ? "&" : "?";
  redirect(error ? `${path}${sep}error=${encodeURIComponent(error)}` : path);
};
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(str(f, k) || 0);

export async function setCurrency(f: FormData) {
  const c = str(f, "currency") === "SGD" ? "SGD" : "USD";
  (await cookies()).set("ccy", c, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
  back(str(f, "returnTo") || "/");
}

/* ---------- watchlists ---------- */
export async function createWatchlist(f: FormData) {
  const name = str(f, "name");
  if (!name) return back("/watchlists", "Name is required.");
  try { await run("INSERT INTO watchlists (name) VALUES (?)", [name]); }
  catch { return back("/watchlists", `A watchlist named "${name}" already exists.`); }
  revalidatePath("/watchlists");
  back("/watchlists");
}
export async function deleteWatchlist(f: FormData) {
  await run("DELETE FROM watchlist_items WHERE watchlist_id = ?", [num(f, "id")]);
  await run("DELETE FROM watchlists WHERE id = ?", [num(f, "id")]);
  revalidatePath("/", "layout");
  back("/watchlists");
}
export async function addToWatchlist(f: FormData) {
  const returnTo = str(f, "returnTo") || "/watchlists";
  const symbol = str(f, "symbol").toUpperCase();
  const inst = await getProvider().instrument(symbol);
  if (!inst || inst.kind === "index") return back(returnTo, `Unknown symbol "${symbol}".`);
  await run("INSERT OR IGNORE INTO watchlist_items (watchlist_id, symbol) VALUES (?, ?)", [num(f, "watchlistId"), symbol]);
  revalidatePath("/", "layout");
  back(returnTo);
}
export async function removeFromWatchlist(f: FormData) {
  await run("DELETE FROM watchlist_items WHERE watchlist_id = ? AND symbol = ?", [num(f, "watchlistId"), str(f, "symbol")]);
  revalidatePath("/", "layout");
  back(str(f, "returnTo") || "/watchlists");
}

/* ---------- portfolio ---------- */
const load = (portfolioId: number) =>
  all<Tx>("SELECT id, type, symbol, quantity, price, fee, amount, currency, date FROM transactions WHERE portfolio_id = ?", [portfolioId]);
const noFx = () => 1;
const validate = (txs: Tx[]): string | null => {
  try { computePortfolio(txs, new Map(), noFx, "USD"); return null; }
  catch (e) { return (e as Error).message; }
};

export async function createPortfolio(f: FormData) {
  const name = str(f, "name");
  if (!name) return back("/portfolio", "Name is required.");
  let id: number | bigint | undefined;
  try { id = (await run("INSERT INTO portfolios (name) VALUES (?)", [name])).lastInsertRowid; }
  catch { return back("/portfolio", `A portfolio named "${name}" already exists.`); }
  revalidatePath("/", "layout");
  back(`/portfolio?p=${id}`);
}

export async function addTransaction(f: FormData) {
  const pid = num(f, "portfolioId");
  const here = `/portfolio?p=${pid}`;
  const type = str(f, "type") as TxType;
  const date = str(f, "date");
  if (!["buy", "sell", "dividend", "deposit", "withdraw"].includes(type)) return back(here, "Invalid transaction type.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return back(here, "Date is required.");
  if (date > new Date().toISOString().slice(0, 10)) return back(here, "Date cannot be in the future.");

  let symbol: string | null = null;
  let currency = str(f, "currency") === "SGD" ? "SGD" : "USD";
  const quantity = num(f, "quantity"), price = num(f, "price"), fee = num(f, "fee"), amount = num(f, "amount");
  if (![quantity, price, fee, amount].every((n) => Number.isFinite(n) && n >= 0)) return back(here, "Numbers must be zero or positive.");

  if (type === "buy" || type === "sell" || type === "dividend") {
    symbol = str(f, "symbol").toUpperCase();
    const inst = await getProvider().instrument(symbol);
    if (!inst || inst.kind === "index") return back(here, `Unknown symbol "${symbol}".`);
    currency = inst.currency;
  }
  if ((type === "buy" || type === "sell") && (quantity <= 0 || price <= 0)) return back(here, "Quantity and price must be greater than zero.");
  if (type !== "buy" && type !== "sell" && amount <= 0) return back(here, "Amount must be greater than zero.");

  const candidate: Tx = { id: Number.MAX_SAFE_INTEGER, type, symbol, quantity, price, fee, amount, currency, date };
  const problem = validate([...(await load(pid)), candidate]);
  if (problem) return back(here, problem);

  await run(
    "INSERT INTO transactions (portfolio_id, type, symbol, quantity, price, fee, amount, currency, date, note) VALUES (?,?,?,?,?,?,?,?,?,?)",
    [pid, type, symbol, quantity, price, fee, amount, currency, date, str(f, "note") || null],
  );
  revalidatePath("/", "layout");
  back(here);
}

export async function deleteTransaction(f: FormData) {
  const pid = num(f, "portfolioId");
  const id = num(f, "id");
  const here = `/portfolio?p=${pid}`;
  const problem = validate((await load(pid)).filter((t) => t.id !== id));
  if (problem) return back(here, `Cannot delete: it would make history inconsistent. ${problem}`);
  await run("DELETE FROM transactions WHERE id = ? AND portfolio_id = ?", [id, pid]);
  revalidatePath("/", "layout");
  back(here);
}

/* ---------- sign in / out ---------- */
export async function login(f: FormData) {
  const password = process.env.APP_PASSWORD;
  if (!password) return back("/");
  const { sessionToken, timingSafeEqual, COOKIE } = await import("@/lib/auth");
  const given = String(f.get("password") ?? "");
  if (!timingSafeEqual(given, password)) {
    await new Promise((r) => setTimeout(r, 1000)); // slow down guessing
    return back("/login", "Wrong password.");
  }
  (await cookies()).set(COOKIE, await sessionToken(password), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  back("/");
}

export async function logout() {
  const { COOKIE } = await import("@/lib/auth");
  (await cookies()).delete(COOKIE);
  back("/login");
}
