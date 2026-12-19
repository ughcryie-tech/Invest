import { Change, Prov } from "./ui";
import { fmtNum } from "@/lib/format";
import { indexQuotes } from "@/lib/service";

export async function IndexGrid() {
  const rows = await indexQuotes();
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map(({ inst, quote }) => (
          <div key={inst.symbol} className="rounded-xl border border-line bg-surface p-3">
            <div className="truncate text-xs text-muted">{inst.name}</div>
            <div className="num mt-1 text-lg font-semibold">{fmtNum(quote.value.price)}</div>
            <div className="text-xs"><Change pct={quote.value.changePct} /></div>
          </div>
        ))}
      </div>
      {rows[0] && <div className="mt-2"><Prov meta={rows[0].quote.meta} /></div>}
    </div>
  );
}
