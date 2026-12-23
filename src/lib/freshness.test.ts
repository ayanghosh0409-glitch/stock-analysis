import { describe, expect, it } from "vitest";
import { formatDay, freshnessOf } from "./freshness";

describe("freshnessOf", () => {
  it("uses the two dates when the file has them", () => {
    expect(freshnessOf({ asOf: "2026-12-21", pricesAsOf: "2026-12-21", fundamentalsAsOf: "2026-11-18" })).toEqual({ prices: "2026-12-21", fundamentals: "2026-11-18" });
  });
  it("falls back to asOf for prices when an older file has only that", () => {
    expect(freshnessOf({ asOf: "2026-12-14" })).toEqual({ prices: "2026-12-14", fundamentals: null });
  });
  it("lets the prices date move on while the fundamentals date stays", () => {
    const f = freshnessOf({ asOf: "2026-12-28", pricesAsOf: "2026-12-28", fundamentalsAsOf: "2026-11-18" });
    expect(f.prices).not.toBe(f.fundamentals);
  });
});

describe("formatDay", () => {
  it("writes the day, month name and year", () => {
    expect(formatDay("2026-12-21")).toBe("21 Dec 2026");
    expect(formatDay("2026-11-08")).toBe("8 Nov 2026");
  });
  it("keeps the day whatever the time zone is", () => {
    expect(formatDay("2026-01-01")).toBe("1 Jan 2026");
  });
  it("hands back text it cannot read as it was", () => {
    expect(formatDay("soon")).toBe("soon");
    expect(formatDay("2026-13-01")).toBe("2026-13-01");
  });
});
