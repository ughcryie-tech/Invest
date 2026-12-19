import { getProvider } from "@/lib/providers";
import { fmtMoney } from "@/lib/format";
import { Card, Change, PageTitle, SymbolLink } from "@/components/ui";

export default async function Research({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const p = getProvider();
  const results = q ? await p.search(q) : await p.universe();
  const quotes = await Promise.all(results.map((r) => p.quote(r.symbol)));
  return (
    <div>
      <PageTitle title="Research" sub="Search by ticker or company name. AI research arrives in Phase 2." />
      <form className="mb-5 flex gap-2">
        <input name="q" defaultValue={q} placeholder="e.g. NVDA, DBS, Disney" className="field w-full max-w-md" autoFocus />
        <button className="btn">Search</button>
      </form>
      <Card title={q ? `Results for "${q}"` : "Tracked instruments"}>
        {results.length === 0 ? <p className="text-sm text-muted">No matches.</p> : (
          <table>
            <thead><tr><th>Symbol</th><th>Name</th><th>Exchange</th><th>Industry</th><th className="r">Price</th><th className="r">Day</th></tr></thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={r.symbol}>
                  <td><SymbolLink symbol={r.symbol} /></td><td>{r.name}</td>
                  <td className="text-muted">{r.exchange}</td><td className="text-muted">{r.industry}</td>
                  <td className="r num">{quotes[i] ? fmtMoney(quotes[i]!.value.price, r.currency) : "n/a"}</td>
                  <td className="r">{quotes[i] ? <Change pct={quotes[i]!.value.changePct} /> : "n/a"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
