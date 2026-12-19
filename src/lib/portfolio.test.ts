import test from "node:test";
import assert from "node:assert/strict";
import { computePortfolio, type Tx, type PriceInfo } from "./portfolio";

const tx = (o: Partial<Tx> & Pick<Tx, "id" | "type" | "date">): Tx => ({
  symbol: null, quantity: 0, price: 0, fee: 0, amount: 0, currency: "USD", ...o,
});
const same = () => 1;
const px = (m: Record<string, [number, number, string?]>) =>
  new Map<string, PriceInfo>(Object.entries(m).map(([k, [price, prevClose, currency]]) => [k, { price, prevClose, currency: currency ?? "USD" }]));

test("average cost, fees, unrealised P&L and cash", () => {
  const s = computePortfolio([
    tx({ id: 1, type: "deposit", date: "2025-01-01", amount: 10000 }),
    tx({ id: 2, type: "buy", date: "2025-01-02", symbol: "AAA", quantity: 10, price: 100, fee: 5 }),
    tx({ id: 3, type: "buy", date: "2025-01-03", symbol: "AAA", quantity: 10, price: 120, fee: 5 }),
  ], px({ AAA: [130, 125] }), same, "USD");
  const h = s.holdings[0];
  assert.equal(h.quantity, 20);
  assert.equal(h.costBasis, 2210);
  assert.equal(h.avgCost, 110.5);
  assert.equal(h.marketValue, 2600);
  assert.equal(h.unrealised, 390);
  assert.equal(s.dailyPnl, 100);
  assert.equal(s.cash.USD, 10000 - 2210);
  assert.equal(s.totalValue, 2600 + 7790);
});

test("partial sell realises P&L against average cost and keeps remaining basis", () => {
  const s = computePortfolio([
    tx({ id: 1, type: "buy", date: "2025-01-02", symbol: "AAA", quantity: 10, price: 100, fee: 0 }),
    tx({ id: 2, type: "buy", date: "2025-01-03", symbol: "AAA", quantity: 10, price: 120, fee: 0 }),
    tx({ id: 3, type: "sell", date: "2025-02-01", symbol: "AAA", quantity: 5, price: 150, fee: 5 }),
  ], px({ AAA: [150, 150] }), same, "USD");
  // avg cost 110; proceeds 750-5=745; basis sold 550 => realised 195
  assert.equal(s.realised, 195);
  assert.equal(s.holdings[0].quantity, 15);
  assert.equal(s.holdings[0].costBasis, 1650);
});

test("dividends count towards total P&L and cash", () => {
  const s = computePortfolio([
    tx({ id: 1, type: "buy", date: "2025-01-02", symbol: "AAA", quantity: 10, price: 100 }),
    tx({ id: 2, type: "dividend", date: "2025-03-01", symbol: "AAA", amount: 12 }),
  ], px({ AAA: [100, 100] }), same, "USD");
  assert.equal(s.dividends, 12);
  assert.equal(s.totalPnl, 12);
  assert.equal(s.returnPct, 1.2);
});

test("selling more than held throws", () => {
  assert.throws(() => computePortfolio([
    tx({ id: 1, type: "buy", date: "2025-01-02", symbol: "AAA", quantity: 1, price: 10 }),
    tx({ id: 2, type: "sell", date: "2025-01-03", symbol: "AAA", quantity: 2, price: 10 }),
  ], px({ AAA: [10, 10] }), same, "USD"), /only 1 held/);
});

test("replays by date, not insertion order", () => {
  const s = computePortfolio([
    tx({ id: 2, type: "sell", date: "2025-02-01", symbol: "AAA", quantity: 1, price: 20 }),
    tx({ id: 1, type: "buy", date: "2025-01-01", symbol: "AAA", quantity: 1, price: 10 }),
  ], px({}), same, "USD");
  assert.equal(s.realised, 10);
});

test("multi-currency converts to display currency", () => {
  const fx = (f: string, t: string) => (f === t ? 1 : f === "SGD" && t === "USD" ? 0.75 : 1 / 0.75);
  const s = computePortfolio([
    tx({ id: 1, type: "buy", date: "2025-01-02", symbol: "D05.SI", quantity: 100, price: 40, currency: "SGD" }),
    tx({ id: 2, type: "buy", date: "2025-01-02", symbol: "AAA", quantity: 10, price: 100, currency: "USD" }),
  ], px({ "D05.SI": [50, 50, "SGD"], AAA: [100, 100] }), fx, "USD");
  assert.equal(s.marketValue, 5000 * 0.75 + 1000);
  assert.equal(s.unrealised, 1000 * 0.75);
});

test("holding without a price is reported, not guessed", () => {
  const s = computePortfolio([
    tx({ id: 1, type: "buy", date: "2025-01-02", symbol: "ZZZ", quantity: 1, price: 10 }),
  ], px({}), same, "USD");
  assert.deepEqual(s.unpriced, ["ZZZ"]);
  assert.equal(s.holdings[0].marketValue, null);
  assert.equal(s.marketValue, 0);
});
