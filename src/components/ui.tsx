import type { ReactNode } from "react";
import Link from "next/link";
import type { Meta } from "@/lib/providers";
import { fmtTime, fmtPct, tone } from "@/lib/format";

export function Card({ title, aside, children, className = "" }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface ${className}`}>
      {(title || aside) && (
        <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-1">
          <h2 className="text-sm font-semibold text-fg">{title}</h2>
          <div className="text-xs text-muted">{aside}</div>
        </header>
      )}
      <div className="p-4 pt-3">{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, valueClass = "" }: { label: string; value: ReactNode; sub?: ReactNode; valueClass?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className={`num mt-1 text-xl font-semibold ${valueClass}`}>{value}</div>
      {sub && <div className="num mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Change({ pct, abs }: { pct: number; abs?: string }) {
  return <span className={`num ${tone(pct)}`}>{abs ? `${abs} ` : ""}{fmtPct(pct)}</span>;
}

const FRESH: Record<Meta["freshness"], string> = {
  live: "Live", delayed: "Delayed", historical: "Historical", sample: "Sample",
};

/** Provenance chip: source, timestamp, currency, freshness, actual/estimated/derived. */
export function Prov({ meta, className = "" }: { meta: Meta; className?: string }) {
  const detail = [
    `Source: ${meta.source}`, `As of: ${fmtTime(meta.asOf)}`, `Currency: ${meta.currency}`,
    `Freshness: ${FRESH[meta.freshness]}`, `Basis: ${meta.basis}`, meta.period ? `Period: ${meta.period}` : "",
  ].filter(Boolean).join("\n");
  const sample = meta.freshness === "sample";
  return (
    <span title={detail}
      className={`inline-flex cursor-help items-center rounded border px-1.5 py-px text-[10px] uppercase tracking-wide ${sample ? "border-warn/40 text-warn" : "border-line text-muted"} ${className}`}>
      {FRESH[meta.freshness]} · {meta.basis}
    </span>
  );
}

export function SampleBanner() {
  return (
    <div role="note" className="border-b border-warn/30 bg-warn/10 px-4 py-2 text-center text-xs text-warn">
      <strong>Sample data.</strong> Prices, fundamentals and FX rates are generated for development and are not real. Nothing here is investment advice.
    </div>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return <div role="alert" className="mb-4 rounded-lg border border-neg/40 bg-neg/10 px-3 py-2 text-sm text-neg">{message}</div>;
}

export function SymbolLink({ symbol, children }: { symbol: string; children?: ReactNode }) {
  return <Link href={`/stock/${encodeURIComponent(symbol)}`} className="font-medium text-accent hover:underline">{children ?? symbol}</Link>;
}

export function PageTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Bars({ items }: { items: { label: string; value: number }[] }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between text-xs"><span>{i.label}</span><span className="num text-muted">{((i.value / total) * 100).toFixed(1)}%</span></div>
          <div className="mt-1 h-1.5 rounded bg-raised"><div className="h-1.5 rounded bg-accent" style={{ width: `${(i.value / total) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
