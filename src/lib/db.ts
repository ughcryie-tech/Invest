import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const g = globalThis as unknown as { __db?: Database.Database };

export function db(): Database.Database {
  if (g.__db) return g.__db;
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "invest.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const d = new Database(file);
  d.pragma("journal_mode = WAL");
  d.pragma("foreign_keys = ON");
  d.exec(`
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
  `);
  if (!d.prepare("SELECT 1 FROM watchlists LIMIT 1").get()) {
    d.prepare("INSERT INTO watchlists (name) VALUES ('Main')").run();
  }
  if (!d.prepare("SELECT 1 FROM portfolios LIMIT 1").get()) {
    d.prepare("INSERT INTO portfolios (name) VALUES ('Long-term')").run();
  }
  g.__db = d;
  return d;
}
