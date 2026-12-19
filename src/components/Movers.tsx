import { Card, Change, SymbolLink } from "./ui";
import { fmtMoney, fmtCompact } from "@/lib/format";
import type { QuotedInstrument } from "@/lib/service";

export function Movers({ rows, n = 5 }: { rows: QuotedInstrument[]; n?: number }) {
  const sorted = [...rows].sort((a, b) => b.quote.value.changePct - a.quote.value.changePct);
  const byVol = [...rows].sort((a, b) => b.quote.value.volume / b.quote.value.avgVolume - a.quote.value.volume / a.quote.value.avgVolume);
  const list = (title: string, items: QuotedInstrument[], volume = false) => (
    <Card title={title}>
      <ul className="divide-y divide-line">
        {items.map(({ inst, quote }) => (
          <li key={inst.symbol} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0"><SymbolLink symbol={inst.symbol} /><div className="truncate text-xs text-muted">{inst.name}</div></div>
            <div className="num text-right">
              <div>{fmtMoney(quote.value.price, inst.currency)}</div>
              {volume
                ? <div className="text-xs text-muted">{fmtCompact(quote.value.volume)} · {(quote.value.volume / quote.value.avgVolume).toFixed(1)}x avg</div>
                : <div className="text-xs"><Change pct={quote.value.changePct} /></div>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {list("Top gainers", sorted.slice(0, n))}
      {list("Top losers", sorted.slice(-n).reverse())}
      {list("Highest volume vs average", byVol.slice(0, n), true)}
    </div>
  );
}
