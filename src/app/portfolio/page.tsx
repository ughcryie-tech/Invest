import Link from "next/link";
import { getProvider } from "@/lib/providers";
import { buildFx, displayCurrency, listPortfolios, listTransactions, summarise } from "@/lib/service";
import { fmtMoney, fmtNum, fmtPct, tone } from "@/lib/format";
import { Bars, Card, ErrorNote, PageTitle, Prov, Stat, SymbolLink } from "@/components/ui";
import { addTransaction, createPortfolio, deleteTransaction } from "../actions";

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ p?: string; error?: string }> }) {
  const sp = await searchParams;
  const portfolios = await listPortfolios();
  const current = portfolios.find((x) => String(x.id) === sp.p) ?? portfolios[0];
  const ccy = await displayCurrency();
  const txs = await listTransactions(current.id);
  const prov = getProvider();

  let summaryOrError: Awaited<ReturnType<typeof summarise>> | string;
  try { summaryOrError = await summarise(txs, ccy); }
  catch (e) { summaryOrError = (e as Error).message; }

  const today = new Date().toISOString().slice(0, 10);
  const err = sp.error ?? (typeof summaryOrError === "string" ? summaryOrError : undefined);

  // Allocation breakdowns (display currency)
  let allocation: Record<string, { label: string; value: number }[]> | null = null;
  if (typeof summaryOrError !== "string") {
    const { summary: s } = summaryOrError;
    const open = s.holdings.filter((h) => h.marketValue);
    const insts = await Promise.all(open.map((h) => prov.instrument(h.symbol)));
    const { fx } = await buildFx();
    const group = (key: (i: number) => string) => {
      const m = new Map<string, number>();
      open.forEach((h, i) => m.set(key(i), (m.get(key(i)) ?? 0) + (h.marketValue as number) * fx(h.currency, ccy)));
      return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
    };
    allocation = {
      "By holding": group((i) => open[i].symbol),
      "By industry": group((i) => insts[i]?.industry ?? "Unknown"),
      "By country": group((i) => insts[i]?.country ?? "Unknown"),
      "By currency": group((i) => open[i].currency),
    };
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Portfolio" sub="Manual tracking, average-cost method. Values shown in your display currency."
        right={
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {portfolios.map((x) => (
              <Link key={x.id} href={`/portfolio?p=${x.id}`} className={`rounded-md px-2.5 py-1 ${x.id === current.id ? "bg-raised text-fg" : "text-muted hover:text-fg"}`}>{x.name}</Link>
            ))}
            <form action={createPortfolio} className="flex gap-1">
              <input name="name" placeholder="New portfolio" className="field !py-1 w-32 text-xs" required />
              <button className="btn-ghost">Add</button>
            </form>
          </div>} />
      <ErrorNote message={err} />

      {typeof summaryOrError !== "string" && (() => {
        const { summary: s, fxMeta } = summaryOrError;
        return (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Total value" value={fmtMoney(s.totalValue, ccy)} />
              <Stat label="Total P&L" value={fmtMoney(s.totalPnl, ccy)} valueClass={tone(s.totalPnl)} sub={s.returnPct == null ? undefined : `${fmtPct(s.returnPct)} on capital deployed`} />
              <Stat label="Unrealised" value={fmtMoney(s.unrealised, ccy)} valueClass={tone(s.unrealised)} />
              <Stat label="Realised" value={fmtMoney(s.realised, ccy)} valueClass={tone(s.realised)} />
              <Stat label="Cost basis" value={fmtMoney(s.costBasis, ccy)} />
              <Stat label="Dividends" value={fmtMoney(s.dividends, ccy)} />
              <Stat label="Cash" value={fmtMoney(s.cashDisplay, ccy)}
                sub={Object.entries(s.cash).map(([c, n]) => fmtMoney(n, c)).join(" · ") || undefined} />
              <Stat label="Daily P&L" value={fmtMoney(s.dailyPnl, ccy)} valueClass={tone(s.dailyPnl)} />
            </div>
            <div className="flex items-center gap-2 text-xs text-muted">Prices and FX: <Prov meta={fxMeta} />
              {s.unpriced.length > 0 && <span className="text-warn">No price available for {s.unpriced.join(", ")}; excluded from value.</span>}
            </div>

            <Card title="Holdings">
              {s.holdings.filter((h) => h.quantity > 0).length === 0 ? <p className="text-sm text-muted">No open positions.</p> : (
                <div className="overflow-x-auto">
                  <table>
                    <thead><tr><th>Symbol</th><th className="r">Qty</th><th className="r">Avg cost</th><th className="r">Price</th><th className="r">Value</th><th className="r">Unrealised</th><th className="r">Day</th></tr></thead>
                    <tbody>
                      {s.holdings.filter((h) => h.quantity > 0).map((h) => (
                        <tr key={h.symbol}>
                          <td><SymbolLink symbol={h.symbol} /></td>
                          <td className="r num">{fmtNum(h.quantity, 0 + (h.quantity % 1 ? 4 : 0))}</td>
                          <td className="r num">{fmtMoney(h.avgCost, h.currency)}</td>
                          <td className="r num">{fmtMoney(h.price, h.currency)}</td>
                          <td className="r num">{fmtMoney(h.marketValue, h.currency)}</td>
                          <td className={`r num ${tone(h.unrealised)}`}>{fmtMoney(h.unrealised, h.currency)} <span className="text-xs">({fmtPct(h.unrealisedPct)})</span></td>
                          <td className={`r num ${tone(h.dailyPnl)}`}>{fmtMoney(h.dailyPnl, h.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-2 text-xs text-muted">Rows are in each holding&apos;s own currency; the summary above is converted to {ccy}.</p>
            </Card>

            {allocation && Object.values(allocation).some((a) => a.length) && (
              <div className="grid gap-4 md:grid-cols-4">
                {Object.entries(allocation).map(([title, items]) => (
                  <Card key={title} title={title}><Bars items={items} /></Card>
                ))}
              </div>
            )}
          </>
        );
      })()}

      <Card title="Add transaction">
        <form action={addTransaction} className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <input type="hidden" name="portfolioId" value={current.id} />
          <label className="text-xs text-muted">Type
            <select name="type" className="field mt-1 w-full">
              <option value="buy">Buy</option><option value="sell">Sell</option><option value="dividend">Dividend</option>
              <option value="deposit">Deposit</option><option value="withdraw">Withdrawal</option>
            </select></label>
          <label className="text-xs text-muted">Date<input type="date" name="date" defaultValue={today} max={today} className="field mt-1 w-full" required /></label>
          <label className="text-xs text-muted">Symbol (buy/sell/dividend)<input name="symbol" placeholder="NVDA" className="field mt-1 w-full" /></label>
          <label className="text-xs text-muted">Currency (deposit/withdraw)
            <select name="currency" className="field mt-1 w-full"><option>USD</option><option>SGD</option></select></label>
          <label className="text-xs text-muted">Quantity<input name="quantity" type="number" step="any" min="0" className="field mt-1 w-full" /></label>
          <label className="text-xs text-muted">Price per unit<input name="price" type="number" step="any" min="0" className="field mt-1 w-full" /></label>
          <label className="text-xs text-muted">Fee<input name="fee" type="number" step="any" min="0" className="field mt-1 w-full" /></label>
          <label className="text-xs text-muted">Amount (dividend/deposit/withdraw)<input name="amount" type="number" step="any" min="0" className="field mt-1 w-full" /></label>
          <label className="col-span-2 text-xs text-muted md:col-span-3">Note<input name="note" className="field mt-1 w-full" /></label>
          <div className="flex items-end"><button className="btn w-full">Add</button></div>
        </form>
      </Card>

      <Card title="Transaction history">
        {txs.length === 0 ? <p className="text-sm text-muted">No transactions yet.</p> : (
          <div className="overflow-x-auto">
            <table>
              <thead><tr><th>Date</th><th>Type</th><th>Symbol</th><th className="r">Qty</th><th className="r">Price</th><th className="r">Fee</th><th className="r">Amount</th><th /></tr></thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.id}>
                    <td className="num">{t.date}</td><td className="capitalize">{t.type}</td>
                    <td>{t.symbol ? <SymbolLink symbol={t.symbol} /> : <span className="text-muted">{t.currency}</span>}</td>
                    <td className="r num">{t.quantity ? fmtNum(t.quantity, t.quantity % 1 ? 4 : 0) : ""}</td>
                    <td className="r num">{t.price ? fmtMoney(t.price, t.currency) : ""}</td>
                    <td className="r num">{t.fee ? fmtMoney(t.fee, t.currency) : ""}</td>
                    <td className="r num">{t.amount ? fmtMoney(t.amount, t.currency) : ""}</td>
                    <td className="r">
                      <form action={deleteTransaction}>
                        <input type="hidden" name="id" value={t.id} /><input type="hidden" name="portfolioId" value={current.id} />
                        <button className="btn-ghost" aria-label={`Delete transaction ${t.id}`}>Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-muted">Editing is done by deleting and re-adding. Deleting a transaction that later sales depend on is blocked.</p>
      </Card>
    </div>
  );
}
