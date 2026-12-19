# INVEST

Personal investment intelligence platform (single user). See the product spec for the full vision; this repo currently implements **Phase 1**.

## Run

```bash
npm install
cp .env.example .env     # optional
npm run dev              # http://localhost:3000
npm test                 # portfolio maths
```

## Data honesty

The only provider today is `sample`: deterministic, generated numbers shown with a visible **Sample** banner and per-value provenance chips. Setting `MARKET_DATA_PROVIDER` to anything else raises an error. The app never falls back to sample data silently.

## Phase 1 status

| Feature | State |
|---|---|
| Overview dashboard (portfolio stats, indices, movers, watchlist, USD/SGD) | Done |
| Stock search and company pages (chart, performance, fundamentals, provenance) | Done |
| Watchlists | Done |
| Manual portfolio (buy/sell/dividend/deposit/withdraw, multiple portfolios, allocation) | Done |
| Market overview | Indices and movers; FX, commodities, bonds, economic data not yet |
| Live market data | Not started: needs a provider key (Finnhub / FMP) |
| Light theme, dashboard customisation, date ranges | Not started |
| Portfolio vs benchmark (time-weighted) | Not started |

## Layout

- `src/lib/providers/` provider interface (with provenance metadata) and the sample provider
- `src/lib/portfolio.ts` pure portfolio calculations (average cost), tested in `portfolio.test.ts`
- `src/lib/db.ts` SQLite schema (`data/invest.db`, git-ignored)
- `src/app/actions.ts` server actions with validation (no overselling, no unknown symbols)
