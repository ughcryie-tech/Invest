// Pure portfolio maths. Average-cost method. No I/O so it is easy to test.

export type TxType = "buy" | "sell" | "dividend" | "deposit" | "withdraw";

export interface Tx {
  id: number;
  type: TxType;
  symbol: string | null;
  quantity: number;
  price: number;
  fee: number;
  amount: number; // dividend / deposit / withdraw cash amount
  currency: string;
  date: string;
}

export interface PriceInfo { price: number; prevClose: number; currency: string }

export interface Holding {
  symbol: string;
  quantity: number;
  costBasis: number; // native currency, open position only
  avgCost: number;
  currency: string;
  price: number | null;
  marketValue: number | null;
  unrealised: number | null;
  unrealisedPct: number | null;
  dailyPnl: number | null;
  realised: number;
  dividends: number;
}

export interface Summary {
  currency: string; // display currency
  holdings: Holding[];
  cash: Record<string, number>; // per native currency
  cashDisplay: number;
  marketValue: number;
  costBasis: number;
  unrealised: number;
  realised: number;
  dividends: number;
  totalPnl: number;
  dailyPnl: number;
  capitalDeployed: number; // sum of buy outlays incl. fees
  returnPct: number | null; // totalPnl / capitalDeployed
  totalValue: number; // market value + cash
  unpriced: string[]; // holdings with no price
}

export type Fx = (from: string, to: string) => number;

export function computePortfolio(
  txs: Tx[], prices: Map<string, PriceInfo>, fx: Fx, display: string,
): Summary {
  const ordered = [...txs].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const pos = new Map<string, { qty: number; cost: number; cur: string; realised: number; div: number }>();
  const cash: Record<string, number> = {};
  const addCash = (c: string, n: number) => { cash[c] = (cash[c] ?? 0) + n; };
  let capitalDeployed = 0;

  for (const t of ordered) {
    const cur = t.currency;
    switch (t.type) {
      case "deposit": addCash(cur, t.amount); break;
      case "withdraw": addCash(cur, -t.amount); break;
      case "buy": {
        if (!t.symbol) throw new Error(`Transaction ${t.id}: buy without symbol`);
        const outlay = t.quantity * t.price + t.fee;
        const p = pos.get(t.symbol) ?? { qty: 0, cost: 0, cur, realised: 0, div: 0 };
        p.qty += t.quantity; p.cost += outlay;
        pos.set(t.symbol, p);
        addCash(cur, -outlay);
        capitalDeployed += outlay * fx(cur, display);
        break;
      }
      case "sell": {
        if (!t.symbol) throw new Error(`Transaction ${t.id}: sell without symbol`);
        const p = pos.get(t.symbol);
        if (!p || t.quantity > p.qty + 1e-9) {
          throw new Error(`Cannot sell ${t.quantity} ${t.symbol} on ${t.date}: only ${p?.qty ?? 0} held at that date`);
        }
        const avg = p.cost / p.qty;
        const proceeds = t.quantity * t.price - t.fee;
        p.realised += proceeds - avg * t.quantity;
        p.cost -= avg * t.quantity; p.qty -= t.quantity;
        if (p.qty < 1e-9) { p.qty = 0; p.cost = 0; }
        addCash(cur, proceeds);
        break;
      }
      case "dividend": {
        if (!t.symbol) throw new Error(`Transaction ${t.id}: dividend without symbol`);
        const p = pos.get(t.symbol) ?? { qty: 0, cost: 0, cur, realised: 0, div: 0 };
        p.div += t.amount; pos.set(t.symbol, p);
        addCash(cur, t.amount);
        break;
      }
    }
  }

  const holdings: Holding[] = [];
  const unpriced: string[] = [];
  let marketValue = 0, costBasis = 0, unrealised = 0, realised = 0, dividends = 0, dailyPnl = 0;

  for (const [symbol, p] of pos) {
    const px = prices.get(symbol);
    const toDisp = fx(p.cur, display);
    realised += p.realised * toDisp;
    dividends += p.div * toDisp;
    if (p.qty === 0) {
      holdings.push({ symbol, quantity: 0, costBasis: 0, avgCost: 0, currency: p.cur, price: px?.price ?? null,
        marketValue: 0, unrealised: 0, unrealisedPct: null, dailyPnl: 0, realised: p.realised, dividends: p.div });
      continue;
    }
    const mv = px ? px.price * p.qty : null;
    const unr = mv !== null ? mv - p.cost : null;
    const day = px ? (px.price - px.prevClose) * p.qty : null;
    if (mv === null) unpriced.push(symbol);
    else { marketValue += mv * toDisp; unrealised += (unr as number) * toDisp; dailyPnl += (day as number) * toDisp; }
    costBasis += p.cost * toDisp;
    holdings.push({
      symbol, quantity: p.qty, costBasis: p.cost, avgCost: p.cost / p.qty, currency: p.cur,
      price: px?.price ?? null, marketValue: mv, unrealised: unr,
      unrealisedPct: unr !== null && p.cost > 0 ? (unr / p.cost) * 100 : null,
      dailyPnl: day, realised: p.realised, dividends: p.div,
    });
  }

  const cashDisplay = Object.entries(cash).reduce((s, [c, n]) => s + n * fx(c, display), 0);
  const totalPnl = unrealised + realised + dividends;
  return {
    currency: display, holdings, cash, cashDisplay, marketValue, costBasis, unrealised, realised,
    dividends, totalPnl, dailyPnl, capitalDeployed,
    returnPct: capitalDeployed > 0 ? (totalPnl / capitalDeployed) * 100 : null,
    totalValue: marketValue + cashDisplay, unpriced,
  };
}
