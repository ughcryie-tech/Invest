import { db } from "@/lib/db";
import { getProvider } from "@/lib/providers";
import { fmtMoney } from "@/lib/format";
import { Card, Change, ErrorNote, PageTitle, SymbolLink } from "@/components/ui";
import { addToWatchlist, createWatchlist, deleteWatchlist, removeFromWatchlist } from "../actions";

export default async function Watchlists({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const lists = db().prepare("SELECT id, name FROM watchlists ORDER BY id").all() as { id: number; name: string }[];
  const items = db().prepare("SELECT watchlist_id id, symbol FROM watchlist_items ORDER BY added_at").all() as { id: number; symbol: string }[];
  const p = getProvider();
  const symbols = [...new Set(items.map((i) => i.symbol))];
  const [insts, quotes] = await Promise.all([
    Promise.all(symbols.map((s) => p.instrument(s))), Promise.all(symbols.map((s) => p.quote(s))),
  ]);
  const info = new Map(symbols.map((s, i) => [s, { inst: insts[i], quote: quotes[i] }]));

  return (
    <div className="space-y-5">
      <PageTitle title="Watchlists" sub="Track companies without owning them." />
      <ErrorNote message={error} />
      <form action={createWatchlist} className="flex gap-2">
        <input name="name" placeholder="New watchlist name" className="field" required />
        <button className="btn">Create</button>
      </form>
      {lists.map((l) => (
        <Card key={l.id} title={l.name} aside={
          <form action={deleteWatchlist}><input type="hidden" name="id" value={l.id} /><button className="btn-ghost">Delete list</button></form>}>
          <table>
            <tbody>
              {items.filter((i) => i.id === l.id).map((i) => {
                const d = info.get(i.symbol);
                return (
                  <tr key={i.symbol}>
                    <td><SymbolLink symbol={i.symbol} /> <span className="text-xs text-muted">{d?.inst?.name}</span></td>
                    <td className="r num">{d?.quote && d.inst ? fmtMoney(d.quote.value.price, d.inst.currency) : "n/a"}</td>
                    <td className="r">{d?.quote ? <Change pct={d.quote.value.changePct} /> : "n/a"}</td>
                    <td className="r">
                      <form action={removeFromWatchlist}>
                        <input type="hidden" name="watchlistId" value={l.id} /><input type="hidden" name="symbol" value={i.symbol} />
                        <button className="btn-ghost" aria-label={`Remove ${i.symbol}`}>Remove</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <form action={addToWatchlist} className="mt-3 flex gap-2">
            <input type="hidden" name="watchlistId" value={l.id} />
            <input name="symbol" placeholder="Add ticker, e.g. NVDA or D05.SI" className="field" required />
            <button className="btn-ghost">Add</button>
          </form>
        </Card>
      ))}
    </div>
  );
}
