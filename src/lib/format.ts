export const fmtNum = (n: number | null | undefined, digits = 2) =>
  n == null || Number.isNaN(n) ? "n/a" : n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function fmtMoney(n: number | null | undefined, cur: string, digits = 2) {
  if (n == null || Number.isNaN(n)) return "n/a";
  const sym = cur === "USD" ? "US$" : cur === "SGD" ? "S$" : cur === "pts" ? "" : cur + " ";
  const sign = n < 0 ? "-" : "";
  return `${sign}${sym}${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function fmtCompact(n: number | null | undefined, cur = "") {
  if (n == null || Number.isNaN(n)) return "n/a";
  const abs = Math.abs(n);
  const sym = cur === "USD" ? "US$" : cur === "SGD" ? "S$" : "";
  const [v, s] = abs >= 1e12 ? [abs / 1e12, "T"] : abs >= 1e9 ? [abs / 1e9, "B"] : abs >= 1e6 ? [abs / 1e6, "M"] : [abs, ""];
  return `${n < 0 ? "-" : ""}${sym}${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}${s}`;
}

export const fmtPct = (n: number | null | undefined, digits = 2, signed = true) =>
  n == null || Number.isNaN(n) ? "n/a" : `${signed && n > 0 ? "+" : ""}${n.toFixed(digits)}%`;

export const tone = (n: number | null | undefined) =>
  n == null || n === 0 || Number.isNaN(n) ? "text-muted" : n > 0 ? "text-pos" : "text-neg";

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" }) + " SGT";
