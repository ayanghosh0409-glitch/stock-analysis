import { describe, expect, it } from "vitest";
import { RESUME_KEY, placeAdded, saveResume, takeResume, type Mine } from "./mine";
import type { Stock } from "./types";

const stock = (symbol: string): Stock => ({ name: symbol, symbol, marketCap: 1, revenue: 1, profit: 1, roe: 0.2, roce: 0.2, pe: 10, price: 1, high52: 2, low52: 1, profitHistory: null, roe5y: null, roceHistory: null, notes: [] });
const sec = (name: string, ...symbols: string[]) => ({ name, stocks: symbols.map(stock) });
const mine = (symbol: string, sector: string): Mine => ({ ticker: `${symbol}.NS`, sector, addedAt: "2026-12-17T00:00:00Z", stock: stock(symbol) });

describe("placeAdded", () => {
  it("places each stock in its sector", () => {
    const out = placeAdded([mine("X", "Banking")], [sec("IT", "TCS"), sec("Banking", "HDFCBANK")]);
    expect(out).toEqual([{ sector: "Banking", stock: stock("X"), ticker: "X.NS" }]);
  });
  it("leaves out a stock whose sector the page does not have", () => {
    expect(placeAdded([mine("X", "Gone")], [sec("IT")])).toEqual([]);
  });
  it("leaves out a stock the sector has taken in since, so it never shows twice", () => {
    expect(placeAdded([mine("X", "IT")], [sec("IT", "X")])).toEqual([]);
  });
  it("shows a company once", () => {
    expect(placeAdded([mine("X", "IT"), mine("X", "Banking")], [sec("IT"), sec("Banking")])).toHaveLength(1);
  });
});

describe("the card saved across sign-in", () => {
  const store = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), raw: m };
  };
  const r = { query: "stock x", ticker: "STKX.NS", name: "Stock X Ltd" };

  it("comes back once, then is gone", () => {
    const s = store();
    saveResume(s, r, 1_000);
    expect(takeResume(s, 2_000)).toEqual(r);
    expect(takeResume(s, 2_000)).toBeNull();
  });
  it("is ignored after half an hour", () => {
    const s = store();
    saveResume(s, r, 0);
    expect(takeResume(s, 31 * 60_000)).toBeNull();
    expect(s.raw.has(RESUME_KEY)).toBe(false);
  });
  it("is ignored when it is damaged", () => {
    const s = store();
    s.setItem(RESUME_KEY, "{not json");
    expect(takeResume(s)).toBeNull();
    s.setItem(RESUME_KEY, JSON.stringify({ query: 1, ticker: "A", name: "B", at: Date.now() }));
    expect(takeResume(s)).toBeNull();
  });
  it("does not throw when storage does", () => {
    const bad = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); }, removeItem: () => {} };
    expect(() => saveResume(bad, r)).not.toThrow();
    expect(takeResume(bad)).toBeNull();
  });
});
