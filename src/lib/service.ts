import { cookies } from "next/headers";
import { db } from "./db";
import { getProvider, type Instrument, type Quote, type Sourced, type Meta } from "./providers";
import { computePortfolio, type Fx, type PriceInfo, type Summary, type Tx } from "./portfolio";

export const CURRENCIES = ["USD", "SGD"] as const;

export async function displayCurrency(): Promise<string> {
  const c = (await cookies()).get("ccy")?.value;
  return c === "SGD" ? "SGD" : "USD";
}

export async function buildFx(): Promise<{ fx: Fx; meta: Meta }> {
  const p = getProvider();
  const [usdSgd, sgdUsd] = await Promise.all([p.fxRate("USD", "SGD"), p.fxRate("SGD", "USD")]);
  const fx: Fx = (from, to) => (from === to ? 1 : from === "USD" && to === "SGD" ? usdSgd.value : from === "SGD" && to === "USD" ? sgdUsd.value : NaN);
  return { fx, meta: usdSgd.meta };
}

export interface QuotedInstrument { inst: Instrument; quote: Sourced<Quote> }

export async function universeQuotes(): Promise<QuotedInstrument[]> {
  const p = getProvider();
  const list = await p.universe();
  const quotes = await Promise.all(list.map((i) => p.quote(i.symbol)));
  return list.flatMap((inst, k) => (quotes[k] ? [{ inst, quote: quotes[k]! }] : []));
}

export async function indexQuotes() {
  const p = getProvider();
  const syms = ["^GSPC", "^IXIC", "^DJI", "^RUT", "^STI", "^N225", "^HSI"];
  const out = await Promise.all(syms.map(async (s) => ({ inst: await p.instrument(s), quote: await p.quote(s) })));
  return out.flatMap((o) => (o.inst && o.quote ? [{ inst: o.inst, quote: o.quote }] : []));
}

export interface Portfolio { id: number; name: string }
export const listPortfolios = (): Portfolio[] => db().prepare("SELECT id, name FROM portfolios ORDER BY id").all() as Portfolio[];

export function listTransactions(portfolioId: number): Tx[] {
  return db().prepare(
    "SELECT id, type, symbol, quantity, price, fee, amount, currency, date FROM transactions WHERE portfolio_id = ? ORDER BY date DESC, id DESC",
  ).all(portfolioId) as Tx[];
}

export async function priceMap(symbols: string[]): Promise<Map<string, PriceInfo>> {
  const p = getProvider();
  const uniq = [...new Set(symbols)];
  const res = await Promise.all(uniq.map(async (s) => [s, await p.quote(s)] as const));
  const inst = await Promise.all(uniq.map((s) => p.instrument(s)));
  const m = new Map<string, PriceInfo>();
  res.forEach(([s, q], i) => {
    if (q) m.set(s, { price: q.value.price, prevClose: q.value.prevClose, currency: inst[i]?.currency ?? q.meta.currency });
  });
  return m;
}

export async function summarise(txs: Tx[], display: string): Promise<{ summary: Summary; fxMeta: Meta }> {
  const { fx, meta } = await buildFx();
  const prices = await priceMap(txs.flatMap((t) => (t.symbol ? [t.symbol] : [])));
  return { summary: computePortfolio(txs, prices, fx, display), fxMeta: meta };
}

// All portfolios combined, for the dashboard.
export async function summariseAll(display: string) {
  const txs = db().prepare(
    "SELECT id, type, symbol, quantity, price, fee, amount, currency, date FROM transactions",
  ).all() as Tx[];
  return summarise(txs, display);
}
