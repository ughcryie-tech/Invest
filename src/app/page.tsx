import Link from "next/link";
import { db } from "@/lib/db";
import { getProvider } from "@/lib/providers";
import { displayCurrency, summariseAll, universeQuotes } from "@/lib/service";
import { fmtMoney, fmtPct, tone } from "@/lib/format";
import { Card, Change, PageTitle, Prov, Stat, SymbolLink } from "@/components/ui";
import { IndexGrid } from "@/components/IndexGrid";
import { Movers } from "@/components/Movers";

export default async function Overview() {
  const ccy = await displayCurrency();
  const [{ summary: s, fxMeta }, rows] = await Promise.all([summariseAll(ccy), universeQuotes()]);
  const p = getProvider();
  const items = db().prepare(
    "SELECT w.name wl, i.symbol FROM watchlist_items i JOIN watchlists w ON w.id = i.watchlist_id ORDER BY w.id, i.added_at",
  ).all() as { wl: string; symbol: string }[];
  const quoted = new Map(rows.map((r) => [r.inst.symbol, r]));
  const hasPortfolio = s.holdings.length > 0 || Object.keys(s.cash).length > 0;

  return (
    <div className="space-y-8">
      <PageTitle title="Overview" sub={`Everything in ${ccy}. Switch currency at the top right.`} />

      <section>
        <h2 className="mb-3 text-sm font-semibold text-muted">Portfolio</h2>
        {hasPortfolio ? (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Total value" value={fmtMoney(s.totalValue, ccy)} sub="holdings + cash" />
              <Stat label="Daily P&L" value={fmtMoney(s.dailyPnl, ccy)} valueClass={tone(s.dailyPnl)} />
              <Stat label="Total P&L" value={fmtMoney(s.totalPnl, ccy)} valueClass={tone(s.totalPnl)}
                sub={s.returnPct == null ? undefined : `${fmtPct(s.returnPct)} on capital deployed`} />
              <Stat label="Cash" value={fmtMoney(s.cashDisplay, ccy)} />
              <Stat label="Invested (cost basis)" value={fmtMoney(s.costBasis, ccy)} />
              <Stat label="Unrealised P&L" value={fmtMoney(s.unrealised, ccy)} valueClass={tone(s.unrealised)} />
              <Stat label="Realised P&L" value={fmtMoney(s.realised, ccy)} valueClass={tone(s.realised)} />
              <Stat label="Dividends" value={fmtMoney(s.dividends, ccy)} />
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted">
              Prices and FX: <Prov meta={fxMeta} />
              {s.unpriced.length > 0 && <span className="text-warn">No price for: {s.unpriced.join(", ")}</span>}
            </div>
          </>
        ) : (
          <Card><p className="text-sm text-muted">No transactions yet. <Link className="text-accent hover:underline" href="/portfolio">Add your first holding or deposit</Link>.</p></Card>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-muted">Markets</h2>
        <IndexGrid />
      </section>

      <section><Movers rows={rows} /></section>

      <section>
        <Card title="Watchlist" aside={<Link href="/watchlists" className="hover:text-fg">Manage</Link>}>
          {items.length === 0 ? <p className="text-sm text-muted">Nothing on your watchlists yet.</p> : (
            <table>
              <thead><tr><th>Symbol</th><th>List</th><th className="r">Price</th><th className="r">Day</th></tr></thead>
              <tbody>
                {items.map((it) => {
                  const r = quoted.get(it.symbol);
                  return (
                    <tr key={it.wl + it.symbol}>
                      <td><SymbolLink symbol={it.symbol} /> <span className="text-xs text-muted">{r?.inst.name}</span></td>
                      <td className="text-muted">{it.wl}</td>
                      <td className="r num">{r ? fmtMoney(r.quote.value.price, r.inst.currency) : "n/a"}</td>
                      <td className="r">{r ? <Change pct={r.quote.value.changePct} /> : "n/a"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </section>
      {p.isSample && <p className="text-xs text-muted">Not yet built: date-range selection, unusual-move detection, price-target proximity (see roadmap).</p>}
    </div>
  );
}
