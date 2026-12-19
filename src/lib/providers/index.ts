import { sampleProvider } from "./sample";
import { ProviderNotConfiguredError, type MarketDataProvider } from "./types";

export function getProvider(): MarketDataProvider {
  const id = (process.env.MARKET_DATA_PROVIDER ?? "sample").toLowerCase();
  if (id === "sample") return sampleProvider;
  // Deliberately no fallback: unavailable live data must never be replaced by sample data.
  throw new ProviderNotConfiguredError(id);
}

export * from "./types";
