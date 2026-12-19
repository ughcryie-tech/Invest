import type {
  Bar, Fundamentals, FundamentalKey, Instrument, MarketDataProvider, Meta, Profile,
  Quote, Range, Sourced,
} from "./types";

// ALL numbers here are generated, illustrative values. They are NOT real market data
// and must always be presented with a "sample" label in the UI.

interface Seed {
  symbol: string; name: string; exchange: string; currency: string;
  kind: Instrument["kind"]; industry: string; country: string;
  base: number; vol: number; drift: number;
  description: string; segments: string[];
  f?: {
    mcapB: number; revB: number; revGrowth: number; epsGrowth: number;
    gross: number; op: number; net: number; fcfB: number; debtB: number; cashB: number;
    pe: number; fwdPe: number; ps: number; pb: number; evEbitda: number; div: number;
  };
}

const stock = (
  symbol: string, name: string, exchange: string, currency: string, industry: string,
  country: string, base: number, vol: number, drift: number, description: string,
  segments: string[], f: Seed["f"],
): Seed => ({ symbol, name, exchange, currency, kind: "stock", industry, country, base, vol, drift, description, segments, f });

const SEEDS: Seed[] = [
  stock("AAPL", "Apple Inc.", "NASDAQ", "USD", "Consumer Electronics", "US", 232, 0.016, 0.0004, "Sample profile: designs consumer devices, software and services.", ["Devices", "Services", "Wearables"],
    { mcapB: 3500, revB: 390, revGrowth: 0.05, epsGrowth: 0.08, gross: 0.46, op: 0.31, net: 0.25, fcfB: 100, debtB: 100, cashB: 65, pe: 33, fwdPe: 29, ps: 8.9, pb: 48, evEbitda: 25, div: 0.004 }),
  stock("MSFT", "Microsoft Corporation", "NASDAQ", "USD", "Software", "US", 430, 0.014, 0.0005, "Sample profile: enterprise software, cloud infrastructure and productivity tools.", ["Cloud", "Productivity", "Gaming"],
    { mcapB: 3200, revB: 255, revGrowth: 0.14, epsGrowth: 0.15, gross: 0.69, op: 0.45, net: 0.36, fcfB: 70, debtB: 60, cashB: 80, pe: 35, fwdPe: 30, ps: 12.5, pb: 11, evEbitda: 24, div: 0.007 }),
  stock("NVDA", "NVIDIA Corporation", "NASDAQ", "USD", "Semiconductors", "US", 140, 0.032, 0.0008, "Sample profile: accelerated computing and AI chips.", ["Data centre", "Gaming", "Automotive"],
    { mcapB: 3400, revB: 130, revGrowth: 0.9, epsGrowth: 1.1, gross: 0.75, op: 0.62, net: 0.55, fcfB: 60, debtB: 10, cashB: 35, pe: 48, fwdPe: 32, ps: 26, pb: 45, evEbitda: 40, div: 0.0003 }),
  stock("AMD", "Advanced Micro Devices, Inc.", "NASDAQ", "USD", "Semiconductors", "US", 125, 0.028, 0.0002, "Sample profile: CPUs, GPUs and adaptive computing chips.", ["Data centre", "Client", "Embedded"],
    { mcapB: 200, revB: 25, revGrowth: 0.12, epsGrowth: 0.2, gross: 0.5, op: 0.08, net: 0.06, fcfB: 2.5, debtB: 3, cashB: 5, pe: 110, fwdPe: 28, ps: 8, pb: 4, evEbitda: 45, div: 0 }),
  stock("GOOGL", "Alphabet Inc.", "NASDAQ", "USD", "Internet Services", "US", 175, 0.018, 0.0004, "Sample profile: search, advertising, cloud and video platforms.", ["Search", "Cloud", "Subscriptions"],
    { mcapB: 2150, revB: 350, revGrowth: 0.13, epsGrowth: 0.3, gross: 0.58, op: 0.32, net: 0.28, fcfB: 70, debtB: 12, cashB: 95, pe: 22, fwdPe: 19, ps: 6, pb: 6.5, evEbitda: 15, div: 0.005 }),
  stock("AMZN", "Amazon.com, Inc.", "NASDAQ", "USD", "E-commerce & Cloud", "US", 200, 0.02, 0.0004, "Sample profile: online retail, logistics and cloud services.", ["Retail", "Cloud", "Advertising"],
    { mcapB: 2100, revB: 620, revGrowth: 0.11, epsGrowth: 0.5, gross: 0.48, op: 0.1, net: 0.08, fcfB: 40, debtB: 58, cashB: 90, pe: 40, fwdPe: 32, ps: 3.4, pb: 8, evEbitda: 18, div: 0 }),
  stock("DIS", "The Walt Disney Company", "NYSE", "USD", "Media & Entertainment", "US", 110, 0.017, 0.0001, "Sample profile: streaming, theme parks and studio entertainment.", ["Entertainment", "Experiences", "Sports"],
    { mcapB: 200, revB: 91, revGrowth: 0.04, epsGrowth: 0.2, gross: 0.37, op: 0.14, net: 0.08, fcfB: 8, debtB: 42, cashB: 6, pe: 28, fwdPe: 18, ps: 2.2, pb: 1.9, evEbitda: 14, div: 0.008 }),
  stock("NFLX", "Netflix, Inc.", "NASDAQ", "USD", "Media & Entertainment", "US", 900, 0.022, 0.0006, "Sample profile: subscription video streaming.", ["Streaming", "Advertising"],
    { mcapB: 385, revB: 39, revGrowth: 0.15, epsGrowth: 0.6, gross: 0.46, op: 0.27, net: 0.22, fcfB: 7, debtB: 14, cashB: 7, pe: 45, fwdPe: 36, ps: 10, pb: 17, evEbitda: 33, div: 0 }),
  stock("TSLA", "Tesla, Inc.", "NASDAQ", "USD", "Automobiles", "US", 380, 0.038, 0.0004, "Sample profile: electric vehicles and energy storage.", ["Vehicles", "Energy", "Services"],
    { mcapB: 1200, revB: 97, revGrowth: 0.01, epsGrowth: -0.2, gross: 0.18, op: 0.08, net: 0.07, fcfB: 3, debtB: 8, cashB: 36, pe: 170, fwdPe: 120, ps: 12, pb: 18, evEbitda: 90, div: 0 }),
  stock("D05.SI", "DBS Group Holdings", "SGX", "SGD", "Banking", "SG", 45, 0.009, 0.0004, "Sample profile: Singapore-headquartered bank across consumer, SME and institutional banking.", ["Consumer", "Institutional", "Treasury"],
    { mcapB: 128, revB: 22, revGrowth: 0.06, epsGrowth: 0.05, gross: 0.7, op: 0.5, net: 0.42, fcfB: 8, debtB: 60, cashB: 40, pe: 12, fwdPe: 11.5, ps: 5.8, pb: 1.9, evEbitda: 9, div: 0.05 }),
  stock("O39.SI", "Oversea-Chinese Banking Corp", "SGX", "SGD", "Banking", "SG", 16.5, 0.009, 0.0003, "Sample profile: Singapore-headquartered bank with insurance and wealth operations.", ["Consumer", "Wholesale", "Insurance"],
    { mcapB: 74, revB: 14, revGrowth: 0.05, epsGrowth: 0.04, gross: 0.68, op: 0.47, net: 0.4, fcfB: 5, debtB: 35, cashB: 25, pe: 10.5, fwdPe: 10, ps: 5.3, pb: 1.3, evEbitda: 8, div: 0.055 }),
  stock("U11.SI", "United Overseas Bank", "SGX", "SGD", "Banking", "SG", 35, 0.009, 0.0003, "Sample profile: Singapore-headquartered bank with regional consumer and wholesale franchises.", ["Consumer", "Wholesale", "Insurance"],
    { mcapB: 58, revB: 11, revGrowth: 0.03, epsGrowth: 0.02, gross: 0.67, op: 0.46, net: 0.38, fcfB: 4, debtB: 30, cashB: 20, pe: 10, fwdPe: 9.8, ps: 5, pb: 1.2, evEbitda: 8, div: 0.057 }),
  stock("Z74.SI", "Singapore Telecommunications", "SGX", "SGD", "Telecommunications", "SG", 3.6, 0.011, 0.0005, "Sample profile: telecom and digital services across Asia-Pacific.", ["Consumer", "Enterprise"],
    { mcapB: 59, revB: 14, revGrowth: 0.02, epsGrowth: 0.1, gross: 0.5, op: 0.12, net: 0.18, fcfB: 2, debtB: 8, cashB: 1.5, pe: 20, fwdPe: 18, ps: 4.2, pb: 2, evEbitda: 14, div: 0.035 }),
  {
    symbol: "SPY", name: "SPDR S&P 500 ETF Trust", exchange: "NYSE Arca", currency: "USD", kind: "etf",
    industry: "Broad market ETF", country: "US", base: 600, vol: 0.009, drift: 0.0004,
    description: "Sample profile: ETF tracking a large-cap US equity index.", segments: ["Large-cap US equities"],
  },
  {
    symbol: "ES3.SI", name: "SPDR Straits Times Index ETF", exchange: "SGX", currency: "SGD", kind: "etf",
    industry: "Broad market ETF", country: "SG", base: 3.5, vol: 0.006, drift: 0.0003,
    description: "Sample profile: ETF tracking the Singapore Straits Times Index.", segments: ["Singapore large-cap equities"],
  },
];

const INDEX_SEEDS: Seed[] = [
  ["^GSPC", "S&P 500", 6000, "US"], ["^IXIC", "Nasdaq Composite", 19800, "US"],
  ["^DJI", "Dow Jones Industrial Average", 43000, "US"], ["^RUT", "Russell 2000", 2300, "US"],
  ["^STI", "Straits Times Index", 3800, "SG"], ["^N225", "Nikkei 225", 39000, "JP"],
  ["^HSI", "Hang Seng Index", 20000, "HK"],
].map(([symbol, name, base, country]) => ({
  symbol: symbol as string, name: name as string, exchange: "Index", currency: "pts",
  kind: "index" as const, industry: "Index", country: country as string,
  base: base as number, vol: 0.008, drift: 0.0003, description: "", segments: [],
}));

const ALL = [...SEEDS, ...INDEX_SEEDS];
const bySymbol = new Map(ALL.map((s) => [s.symbol, s]));

const SAMPLE_FX_USD_SGD = 1.34;
const SOURCE = "Sample data (generated, not real)";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
}

const BARS = 1300; // ~5 business years
const RANGE_BARS: Record<Range, number> = { "1M": 22, "3M": 64, "6M": 127, "1Y": 253, "3Y": 758, "5Y": 1260 };
const cache = new Map<string, Bar[]>();

function allBars(seed: Seed): Bar[] {
  const hit = cache.get(seed.symbol);
  if (hit) return hit;
  const rnd = mulberry32(hash(seed.symbol));
  const logs: number[] = [0];
  for (let i = 1; i < BARS; i++) logs.push(logs[i - 1] + seed.drift + seed.vol * gauss(rnd));
  // Business-day dates ending today (weekends skipped).
  const dates: string[] = [];
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  while (dates.length < BARS) {
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) dates.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() - 1);
  }
  dates.reverse();
  const last = logs[BARS - 1];
  const bars = logs.map((l, i) => ({
    t: dates[i],
    c: round(seed.base * Math.exp(l - last)),
  }));
  cache.set(seed.symbol, bars);
  return bars;
}
const round = (n: number) => Math.round(n * 100) / 100;

function meta(currency: string, extra: Partial<Meta> = {}): Meta {
  return { source: SOURCE, asOf: new Date().toISOString(), currency, freshness: "sample", basis: "estimated", ...extra };
}
const toInstrument = (s: Seed): Instrument => ({
  symbol: s.symbol, name: s.name, exchange: s.exchange, currency: s.currency,
  kind: s.kind, industry: s.industry, country: s.country,
});

export const sampleProvider: MarketDataProvider = {
  id: "sample",
  isSample: true,

  async search(q) {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return ALL.filter((s) => s.kind !== "index" &&
      (s.symbol.toLowerCase().includes(needle) || s.name.toLowerCase().includes(needle))).map(toInstrument);
  },
  async instrument(symbol) {
    const s = bySymbol.get(symbol);
    return s ? toInstrument(s) : null;
  },
  async universe() {
    return SEEDS.map(toInstrument);
  },
  async quote(symbol) {
    const s = bySymbol.get(symbol);
    if (!s) return null;
    const bars = allBars(s);
    const price = bars[bars.length - 1].c;
    const prevClose = bars[bars.length - 2].c;
    const rnd = mulberry32(hash(symbol + "vol"));
    const avgVolume = Math.round((2e6 + rnd() * 3e7) / 1000) * 1000;
    const volume = Math.round(avgVolume * (0.6 + rnd() * 1.2));
    const q: Quote = {
      symbol, price, prevClose, change: round(price - prevClose),
      changePct: ((price - prevClose) / prevClose) * 100, volume, avgVolume,
    };
    return { value: q, meta: meta(s.currency) };
  },
  async history(symbol, range) {
    const s = bySymbol.get(symbol);
    if (!s) return null;
    const bars = allBars(s);
    return { value: bars.slice(-RANGE_BARS[range]), meta: meta(s.currency, { freshness: "sample", basis: "estimated" }) };
  },
  async profile(symbol) {
    const s = bySymbol.get(symbol);
    if (!s) return null;
    const p: Profile = { description: s.description, segments: s.segments };
    return { value: p, meta: meta(s.currency) };
  },
  async fundamentals(symbol) {
    const s = bySymbol.get(symbol);
    if (!s || !s.f) return null;
    const f = s.f;
    const price = allBars(s).at(-1)!.c;
    const cur = s.currency;
    const B = 1e9;
    const actual = (v: number, period?: string): Sourced<number> => ({ value: v, meta: meta(cur, { period, basis: "estimated" }) });
    const derived = (v: number, period?: string): Sourced<number> => ({ value: v, meta: meta(cur, { period, basis: "derived" }) });
    const equity = (f.mcapB * B) / f.pb;
    const out: Record<FundamentalKey, Sourced<number>> = {
      marketCap: actual(f.mcapB * B),
      revenue: actual(f.revB * B, "TTM (sample)"),
      revenueGrowth: actual(f.revGrowth, "YoY (sample)"),
      netIncome: derived(f.revB * B * f.net, "TTM (sample)"),
      eps: derived(price / f.pe, "TTM (sample)"),
      epsGrowth: actual(f.epsGrowth, "YoY (sample)"),
      grossMargin: actual(f.gross, "TTM (sample)"),
      operatingMargin: actual(f.op, "TTM (sample)"),
      netMargin: actual(f.net, "TTM (sample)"),
      freeCashFlow: actual(f.fcfB * B, "TTM (sample)"),
      totalDebt: actual(f.debtB * B),
      cash: actual(f.cashB * B),
      debtToEquity: derived((f.debtB * B) / equity),
      pe: actual(f.pe), forwardPe: actual(f.fwdPe),
      peg: derived(f.epsGrowth > 0 ? f.pe / (f.epsGrowth * 100) : NaN),
      ps: actual(f.ps), pb: actual(f.pb), evEbitda: actual(f.evEbitda),
      dividendYield: actual(f.div),
    };
    return out;
  },
  async fxRate(from, to) {
    let rate = 1;
    if (from !== to) {
      if (from === "USD" && to === "SGD") rate = SAMPLE_FX_USD_SGD;
      else if (from === "SGD" && to === "USD") rate = 1 / SAMPLE_FX_USD_SGD;
      else throw new Error(`Sample FX supports only USD/SGD, got ${from}->${to}`);
    }
    return { value: rate, meta: meta(to, { basis: "estimated" }) };
  },
};
