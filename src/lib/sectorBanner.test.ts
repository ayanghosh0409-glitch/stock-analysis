import { describe, expect, it } from "vitest";
import { sectorBlurb } from "./sectorBanner";

describe("sectorBlurb", () => {
  it("uses the lines drawn on the design board for IT, Pharma and FMCG", () => {
    expect(sectorBlurb("IT", false)).toEqual({ icon: "it", line: "Software and services" });
    expect(sectorBlurb("Pharma", false)).toEqual({ icon: "pharma", line: "Drugs and healthcare" });
    expect(sectorBlurb("FMCG", false)).toEqual({ icon: "fmcg", line: "Everyday consumer goods" });
  });

  it("covers every other listed sector", () => {
    for (const name of ["Auto", "Auto Components", "Auto Batteries"]) {
      const b = sectorBlurb(name, false);
      expect(b.icon).not.toBe("generic");
      expect(b.line.length).toBeGreaterThan(5);
    }
  });

  it("gives a sector built from Yahoo its own shape and says where it came from, even if it shares a listed name", () => {
    expect(sectorBlurb("Banks", true)).toEqual({ icon: "built", line: "Built from Yahoo: the ten largest companies on NSE" });
    expect(sectorBlurb("IT", true).icon).toBe("built");
  });

  it("falls back to a plain description for an unknown listed sector", () => {
    expect(sectorBlurb("Metals", false).icon).toBe("generic");
  });
});
