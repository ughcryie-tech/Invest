import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getProvider, RANGES, type FundamentalKey, type Range } from "@/lib/providers";
import { fmtCompact, fmtMoney, fmtNum, fmtPct, tone } from "@/lib/format";
import { Card, Change, ErrorNote, PageTitle, Prov } from "@/components/ui";
import { PriceChart } from "@/components/PriceChart";
import { addToWatchlist, removeFromWatchlist } from "../../actions";

type Fmt = "money" | "pct" | "x" | "num";
const GROUPS: { title: string; rows: [FundamentalKey, string, Fmt][] }[] = [
  { title: "Financials", rows: [
    ["revenue", "Revenue", "money"], ["revenueGrowth", "Revenue growth", "pct"], ["netIncome", "Net income", "money"],
    ["eps", "EPS", "num"], ["epsGrowth", "EPS growth", "pct"], ["grossMargin", "Gross margin", "pct"],
    ["operatingMargin", "Operating margin", "pct"], ["netMargin", "Net margin", "pct"], ["freeCashFlow", "Free cash flow", "money"],
    ["totalDebt", "Total debt", "money"], ["cash", "Cash & equivalents", "money"], ["debtToEquity", "Debt / equity", "x"] ] },
  { title: "Valuation", rows: [
    ["pe", "P/E", "x"], ["forwardPe", "Forward P/E", "x"], ["peg", "PEG", "x"], ["ps", "Price / sales", "x"],
    ["pb", "Price / book", "x"], ["evEbitda", "EV / EBITDA", "x"], ["dividendYield", "Dividend yield", "pct"] ] },
];

export default async function Stock({ params, searchParams }: {
  params: Promise<{ symbol: string }>; searchParams: Promise<{ range?: string; error?: string }>;
}) {
  const { symbol: raw } = await params;
  const sp = await searchParams;
  const symbol = decodeURIComponent(raw).toUpperCase();
  const range: Range = (RANGES as string[]).includes(sp.range ?? "") ? (sp.range as Range) : "1Y";
  const p = getProvider();
  const inst = await p.instrument(symbol);
  if (!inst || inst.kind === "index") notFound();

  const [quote, hist, full, profile, fund] = await Promise.all([
    p.quote(symbol), p.history(symbol, range), p.history(symbol, "5Y"), p.profile(symbol), p.fundamentals(symbol),
  ]);
  if (!quote || !hist) throw new Error(`No market data returned for ${symbol}.`);

  const q = quote.value;
  const cur = inst.currency;
  const fb = full?.value ?? [];
  const perf = (n: number) => (fb.length > n ? (fb[fb.length - 1].c / fb[fb.length - 1 - n].c - 1) * 100 : null);
  const perfRows: [string, number | null][] = [["1M", perf(21)], ["3M", perf(63)], ["6M", perf(126)], ["1Y", perf(252)], ["3Y", perf(756)], ["5Y", perf(1259)]];

  const lists = db().prepare("SELECT id, name FROM watchlists ORDER BY id").all() as { id: number; name: string }[];
  const on = new Set((db().prepare("SELECT watchlist_id id FROM watchlist_items WHERE symbol = ?").all(symbol) as { id: number }[]).map((r) => r.id));
  const here = `/stock/${encodeURIComponent(symbol)}`;

  const show = (v: number, f: Fmt) =>
    Number.isNaN(v) ? "n/a" : f === "money" ? fmtCompact(v, cur) : f === "pct" ? fmtPct(v * 100, 1, false) : f === "x" ? `${fmtNum(v, 2)}x` : fmtNum(v, 2);

  return (
    <div className="space-y-5">
      <PageTitle title={`${inst.name} (${inst.symbol})`} sub={`${inst.exchange} · ${inst.industry} · ${inst.country}`}
        right={
          <div className="text-right">
            <div className="num text-3xl font-semibold">{fmtMoney(q.price, cur)}</div>
            <div className="text-sm"><Change pct={q.changePct} abs={fmtNum(q.change)} /></div>
            <div className="mt-1"><Prov meta={quote.meta} /></div>
          </div>} />
      <ErrorNote message={sp.error} />

      <Card title="Price" aside={
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <Link key={r} href={`${here}?range=${r}`} className={`rounded px-2 py-0.5 ${r === range ? "bg-raised text-fg" : "hover:text-fg"}`}>{r}</Link>
          ))}
        </div>}>
        <PriceChart bars={hist.value} currency={cur} />
        <div className="mt-2"><Prov meta={hist.meta} /></div>
      </Card>

      <div className="grid gap-5 md:grid-cols-3">
        <Card title="Performance" className="md:col-span-1">
          <ul className="space-y-1.5 text-sm">
            {perfRows.map(([k, v]) => (
              <li key={k} className="flex justify-between"><span className="text-muted">{k}</span><span className={`num ${tone(v)}`}>{fmtPct(v)}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Price return only; excludes dividends.</p>
        </Card>
        <Card title="About" className="md:col-span-2" aside={profile && <Prov meta={profile.meta} />}>
          <p className="text-sm">{profile?.value.description ?? "No description available."}</p>
          {profile && profile.value.segments.length > 0 && (
            <p className="mt-2 text-xs text-muted">Segments: {profile.value.segments.join(" · ")}</p>
          )}
          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-2 text-xs text-muted">Watchlists</div>
            <div className="flex flex-wrap gap-2">
              {lists.map((l) => (
                <form key={l.id} action={on.has(l.id) ? removeFromWatchlist : addToWatchlist}>
                  <input type="hidden" name="watchlistId" value={l.id} /><input type="hidden" name="symbol" value={symbol} />
                  <input type="hidden" name="returnTo" value={here} />
                  <button className={on.has(l.id) ? "btn" : "btn-ghost"}>{on.has(l.id) ? `✓ ${l.name}` : `+ ${l.name}`}</button>
                </form>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {fund ? (
        <div className="grid gap-5 md:grid-cols-2">
          {GROUPS.map((g) => (
            <Card key={g.title} title={g.title} aside={`Market cap ${fund.marketCap ? fmtCompact(fund.marketCap.value, cur) : "n/a"}`}>
              <table>
                <tbody>
                  {g.rows.map(([k, label, f]) => {
                    const d = fund[k];
                    return (
                      <tr key={k}>
                        <td className="!pl-0 text-muted">{label}</td>
                        <td className="r num">{d ? show(d.value, f) : "n/a"}</td>
                        <td className="r !pr-0">{d && <Prov meta={d.meta} />}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          ))}
        </div>
      ) : (
        <Card title="Fundamentals"><p className="text-sm text-muted">Fundamentals are not available for {inst.kind === "etf" ? "ETFs" : "this instrument"}.</p></Card>
      )}
      <p className="text-xs text-muted">Historical valuation comparisons, industry benchmarks, analyst ratings, competitor comparison and AI assessment arrive in Phase 2.</p>
    </div>
  );
}
