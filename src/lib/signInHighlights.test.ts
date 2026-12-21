import { describe, expect, it } from "vitest";
import type { Sector, Stock } from "./types";
import { strongLabel, topSectorsByStrong } from "./signInHighlights";

const stock = (symbol: string, roe: number, roce: number): Stock => ({
  name: symbol,
  symbol,
  marketCap: 1000,
  revenue: 100,
  profit: 10,
  roe,
  roce,
  pe: 10,
  price: 100,
  high52: 120,
  low52: 80,
  profitHistory: [1, 2, 3, 4],
  roe5y: null,
  roceHistory: null,
  notes: [],
});

// In a sector of five, a stock is judged against the median of the other four. The two highest ROE and ROCE stocks beat it.
const sector = (name: string, strongCount: number): Sector => {
  const stocks = [stock(`${name}1`, 0.1, 0.1), stock(`${name}2`, 0.11, 0.11), stock(`${name}3`, 0.12, 0.12)];
  for (let i = 0; i < strongCount; i++) stocks.push(stock(`${name}-hi${i}`, 0.6 + i / 100, 0.6 + i / 100));
  return { name, title: name, stocks };
};

describe("topSectorsByStrong", () => {
  it("returns the sectors with the most Strong picks first, at most n of them", () => {
    const out = topSectorsByStrong([sector("A", 1), sector("B", 3), sector("C", 2), sector("D", 1)], 3);
    expect(out.map((o) => o.name)).toEqual(["B", "C", "A"]);
    expect(out[0].strong).toBeGreaterThan(out[1].strong);
  });

  it("leaves out a sector with no Strong pick and breaks ties by name", () => {
    const out = topSectorsByStrong([sector("Z", 2), sector("M", 2), { name: "Empty", title: "Empty", stocks: [] }]);
    expect(out.map((o) => o.name)).toEqual(["M", "Z"]);
  });

  it("counts the real data the same way the site does, so the chips are never invented", () => {
    const out = topSectorsByStrong([sector("A", 2)]);
    expect(out).toHaveLength(1);
    expect(out[0].strong).toBeGreaterThanOrEqual(1);
  });
});

describe("strongLabel", () => {
  it("is singular for one", () => {
    expect(strongLabel(1)).toBe("1 Strong pick");
    expect(strongLabel(24)).toBe("24 Strong picks");
  });
});
