import { describe, expect, it } from "vitest";
import { sectorBlurb } from "./sectorBanner";

describe("sectorBlurb", () => {
  it("uses the lines drawn on the design board for the listed sectors it shows", () => {
    expect(sectorBlurb("IT", false)).toEqual({ icon: "it", line: "Software and services" });
    expect(sectorBlurb("Pharma", false)).toEqual({ icon: "pharma", line: "Drugs and healthcare" });
    expect(sectorBlurb("FMCG", false)).toEqual({ icon: "fmcg", line: "Everyday consumer goods" });
    expect(sectorBlurb("Auto", false)).toEqual({ icon: "auto", line: "Vehicles and parts" });
    expect(sectorBlurb("Banking", false)).toEqual({ icon: "bank", line: "Banks and lenders" });
  });

  it("covers every other listed sector", () => {
    for (const name of ["Auto Components", "Auto Batteries"]) {
      const b = sectorBlurb(name, false);
      expect(b.icon).not.toBe("generic");
      expect(b.line.length).toBeGreaterThan(5);
    }
  });

  it("says a built sector came from Yahoo Finance, with the board's picture for airlines and banks", () => {
    expect(sectorBlurb("Airlines", true)).toEqual({ icon: "airline", line: "Built from Yahoo Finance" });
    expect(sectorBlurb("Banks", true)).toEqual({ icon: "bank", line: "Built from Yahoo Finance" });
    expect(sectorBlurb("Metals", true)).toEqual({ icon: "built", line: "Built from Yahoo Finance" });
    expect(sectorBlurb("IT", true).icon).toBe("built");
  });

  it("falls back to a plain description for an unknown listed sector", () => {
    expect(sectorBlurb("Metals", false).icon).toBe("generic");
  });
});
