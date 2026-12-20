import { createClient, type Client, type InValue, type ResultSet } from "@libsql/client";

// Local development: a SQLite file (data/morningstar.db), no setup needed.
// Production (Vercel): set DATABASE_URL (libsql://...) and DATABASE_AUTH_TOKEN for a Turso database.
const g = globalThis as unknown as { __db?: Promise<Client> };

const SCHEMA = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS watchlists (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS watchlist_items (
    watchlist_id INTEGER NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL, added_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (watchlist_id, symbol)
  );
  CREATE TABLE IF NOT EXISTS portfolios (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY,
    portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('buy','sell','dividend','deposit','withdraw')),
    symbol TEXT,
    quantity REAL NOT NULL DEFAULT 0,
    price REAL NOT NULL DEFAULT 0,
    fee REAL NOT NULL DEFAULT 0,
    amount REAL NOT NULL DEFAULT 0,
    currency TEXT NOT NULL,
    date TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_tx_portfolio ON transactions(portfolio_id, date, id);
  INSERT INTO watchlists (name) SELECT 'Main' WHERE NOT EXISTS (SELECT 1 FROM watchlists);
  INSERT INTO portfolios (name) SELECT 'Long-term' WHERE NOT EXISTS (SELECT 1 FROM portfolios);
`;

async function open(): Promise<Client> {
  // TURSO_* are set automatically by Vercel's Turso integration; DATABASE_* are the manual names.
  const url = process.env.TURSO_DATABASE_URL ?? process.env.DATABASE_URL ?? `file:${process.cwd()}/data/morningstar.db`;
  const authToken = process.env.TURSO_AUTH_TOKEN ?? process.env.DATABASE_AUTH_TOKEN;
  if (process.env.VERCEL && url.startsWith("file:")) {
    throw new Error("No database configured. On Vercel, connect a Turso database (see README).");
  }
  const client = createClient({ url, authToken });
  await client.executeMultiple(SCHEMA);
  return client;
}

export function db(): Promise<Client> {
  if (!g.__db) {
    g.__db = open().catch((e) => { g.__db = undefined; throw e; });
  }
  return g.__db;
}

export async function all<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const r = await (await db()).execute({ sql, args });
  return r.rows as unknown as T[];
}

export async function run(sql: string, args: InValue[] = []): Promise<ResultSet> {
  return (await db()).execute({ sql, args });
}
