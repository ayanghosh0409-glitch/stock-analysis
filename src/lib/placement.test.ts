import { describe, expect, it } from "vitest";
import { placementFor, type SectorLike } from "./placement";

const listed = (name: string, n = 9): SectorLike => ({ name, stocks: { length: n } });
const built = (name: string, kind: "sector" | "industry", yahooName: string, n = 10): SectorLike => ({ name, stocks: { length: n }, built: { kind, yahooName } });

const SITE: SectorLike[] = [
  listed("IT", 11),
  listed("Banking", 11),
  built("Banks—Regional", "industry", "Banks—Regional"),
  built("Specialty Retail", "industry", "Specialty Retail"),
  built("Financial Services", "sector", "Financial Services"),
];
const stock = (suggestedSector: string | null, yahooSector: string | null, yahooIndustry: string | null) => ({ suggestedSector, yahooSector, yahooIndustry });

describe("placementFor", () => {
  it("puts a stock in the one listed sector Yahoo's industry maps to", () => {
    expect(placementFor(stock("IT", "Technology", "Information Technology Services"), SITE)).toEqual({ status: "one", option: { name: "IT", listed: true, n: 11, suggested: true } });
  });

  it("puts a stock in the one built sector that has its industry, whatever the dash", () => {
    const p = placementFor(stock(null, "Consumer Cyclical", "Specialty Retail"), SITE);
    expect(p).toMatchObject({ status: "one", option: { name: "Specialty Retail", listed: false, suggested: true } });
    expect(placementFor(stock(null, "Consumer Cyclical", "specialty  retail"), SITE).status).toBe("one");
  });

  it("matches a built industry spelled with a spaced hyphen in the quote but an em dash in the list", () => {
    const sites = [built("Banks—Regional", "industry", "Banks—Regional")];
    expect(placementFor(stock(null, "Financial Services", "Banks - Regional"), sites).status).toBe("one");
  });

  it("asks the person to choose when several sectors fit, the listed one first and suggested", () => {
    const p = placementFor(stock("Banking", "Financial Services", "Banks—Regional"), SITE);
    expect(p.status).toBe("choose");
    if (p.status !== "choose") return;
    expect(p.options.map((o) => o.name)).toEqual(["Banking", "Banks—Regional", "Financial Services"]);
    expect(p.options.map((o) => o.suggested)).toEqual([true, false, false]);
    expect(p.options[0].listed).toBe(true);
  });

  it("suggests the first built sector when none is listed", () => {
    const p = placementFor(stock(null, "Financial Services", "Banks—Regional"), SITE);
    expect(p.status).toBe("choose");
    if (p.status !== "choose") return;
    expect(p.options.map((o) => [o.name, o.suggested])).toEqual([["Banks—Regional", true], ["Financial Services", false]]);
  });

  it("says no sector fits, and what Yahoo calls the company, so the sector can be offered", () => {
    expect(placementFor(stock(null, "Basic Materials", "Specialty Chemicals"), SITE)).toEqual({ status: "none", industry: "Specialty Chemicals", sector: "Basic Materials" });
  });

  it("does not match a listed sector by name alone, or a built one with a different industry", () => {
    expect(placementFor(stock(null, "Technology", "Software"), [listed("Software"), built("Banks—Regional", "industry", "Banks—Regional")]).status).toBe("none");
  });

  it("copes with Yahoo giving no sector or industry at all", () => {
    expect(placementFor(stock(null, null, null), SITE)).toEqual({ status: "none", industry: null, sector: null });
  });

  it("never offers the same sector twice", () => {
    const sites = [built("Specialty Retail", "industry", "Specialty Retail"), built("Specialty Retail (Yahoo)", "industry", "Specialty Retail")];
    const p = placementFor(stock(null, null, "Specialty Retail"), sites);
    expect(p.status).toBe("choose");
    if (p.status === "choose") expect(new Set(p.options.map((o) => o.name)).size).toBe(2);
  });
});
