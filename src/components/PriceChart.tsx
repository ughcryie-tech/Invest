"use client";
import { useId, useState } from "react";

export function PriceChart({ bars, currency }: { bars: { t: string; c: number }[]; currency: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId();
  if (bars.length < 2) return <div className="text-sm text-muted">Not enough data.</div>;
  const W = 800, H = 260, P = 8;
  const min = Math.min(...bars.map((b) => b.c)), max = Math.max(...bars.map((b) => b.c));
  const span = max - min || 1;
  const x = (i: number) => P + (i / (bars.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - min) / span) * (H - 2 * P);
  const line = bars.map((b, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(b.c).toFixed(1)}`).join(" ");
  const up = bars[bars.length - 1].c >= bars[0].c;
  const color = up ? "var(--color-pos)" : "var(--color-neg)";
  const h = hover != null ? bars[hover] : null;

  return (
    <div>
      <div className="num mb-1 h-5 text-xs text-muted">
        {h ? `${h.t} · ${currency} ${h.c.toFixed(2)}` : `${bars[0].t} → ${bars[bars.length - 1].t} · low ${min.toFixed(2)} · high ${max.toFixed(2)}`}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-64 w-full touch-none" role="img" aria-label="Price history chart"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const f = (e.clientX - r.left) / r.width;
          setHover(Math.max(0, Math.min(bars.length - 1, Math.round(f * (bars.length - 1)))));
        }}
        onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" /><stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L${x(bars.length - 1)},${H} L${x(0)},${H} Z`} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="var(--color-muted)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            <line x1={x(hover)} x2={x(hover)} y1={y(bars[hover].c) - 6} y2={y(bars[hover].c) + 6} stroke={color} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </svg>
    </div>
  );
}
