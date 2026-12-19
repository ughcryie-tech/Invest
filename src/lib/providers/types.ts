// Every external data point carries provenance (PRD section 7, "Data integrity").
export type Freshness = "live" | "delayed" | "historical" | "sample";
export type Basis = "actual" | "estimated" | "derived";

export interface Meta {
  source: string;
  asOf: string; // ISO timestamp
  currency: string;
  freshness: Freshness;
  basis: Basis;
  period?: string; // reporting period where relevant
}

export interface Sourced<T> {
  value: T;
  meta: Meta;
}

export interface Instrument {
  symbol: string;
  name: string;
  exchange: string;
  currency: string;
  kind: "stock" | "etf" | "index";
  industry: string;
  country: string;
}

export interface Quote {
  symbol: string;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  volume: number;
  avgVolume: number;
}

export interface Bar {
  t: string; // YYYY-MM-DD
  c: number; // close
}

export type Range = "1M" | "3M" | "6M" | "1Y" | "3Y" | "5Y";
export const RANGES: Range[] = ["1M", "3M", "6M", "1Y", "3Y", "5Y"];

export interface Profile {
  description: string;
  segments: string[];
}

export type FundamentalKey =
  | "marketCap" | "revenue" | "revenueGrowth" | "netIncome" | "eps" | "epsGrowth"
  | "grossMargin" | "operatingMargin" | "netMargin" | "freeCashFlow"
  | "totalDebt" | "cash" | "debtToEquity"
  | "pe" | "forwardPe" | "peg" | "ps" | "pb" | "evEbitda" | "dividendYield";

export type Fundamentals = Partial<Record<FundamentalKey, Sourced<number>>>;

export interface MarketDataProvider {
  readonly id: string;
  readonly isSample: boolean;
  search(query: string): Promise<Instrument[]>;
  instrument(symbol: string): Promise<Instrument | null>;
  universe(): Promise<Instrument[]>;
  quote(symbol: string): Promise<Sourced<Quote> | null>;
  history(symbol: string, range: Range): Promise<Sourced<Bar[]> | null>;
  profile(symbol: string): Promise<Sourced<Profile> | null>;
  fundamentals(symbol: string): Promise<Fundamentals | null>;
  fxRate(from: string, to: string): Promise<Sourced<number>>;
}

export class ProviderNotConfiguredError extends Error {
  constructor(id: string) {
    super(
      `Market data provider "${id}" is not available. Live providers are not implemented yet. ` +
        `Set MARKET_DATA_PROVIDER=sample to use clearly-labelled sample data. ` +
        `The app will not substitute sample data silently.`,
    );
  }
}
