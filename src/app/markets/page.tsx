import { universeQuotes } from "@/lib/service";
import { fmtCompact, fmtMoney } from "@/lib/format";
import { Card, Change, PageTitle, Prov, SymbolLink } from "@/components/ui";
import { IndexGrid } from "@/components/IndexGrid";
import { Movers } from "@/components/Movers";

export default async function Markets() {
  const rows = await universeQuotes();
  return (
    <div className="space-y-8">
      <PageTitle title="Markets" sub="Major indices and the tracked universe. Forex, commodities, bonds and economic indicators arrive in a later phase." />
      <IndexGrid />
      <Movers rows={rows} />
      <Card title="All tracked instruments" aside={rows[0] && <Prov meta={rows[0].quote.meta} />}>
        <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Symbol</th><th>Name</th><th>Exchange</th><th className="r">Price</th><th className="r">Day</th><th className="r">Volume</th></tr></thead>
            <tbody>
              {rows.map(({ inst, quote }) => (
                <tr key={inst.symbol}>
                  <td><SymbolLink symbol={inst.symbol} /></td>
                  <td>{inst.name}</td><td className="text-muted">{inst.exchange}</td>
                  <td className="r num">{fmtMoney(quote.value.price, inst.currency)}</td>
                  <td className="r"><Change pct={quote.value.changePct} /></td>
                  <td className="r num text-muted">{fmtCompact(quote.value.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
