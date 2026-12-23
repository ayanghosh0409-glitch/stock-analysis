import { describe, expect, it } from "vitest";
import { oneOffNote } from "./oneOff";

describe("oneOffNote", () => {
  it("returns the first note that mentions a one-off", () => {
    expect(oneOffNote(["Strong brand", "FY25 profit includes a one-off gain"])).toBe("FY25 profit includes a one-off gain");
  });
  it("also catches other income and tax credits, in any case", () => {
    expect(oneOffNote(["Boosted by Other Income"])).not.toBeNull();
    expect(oneOffNote(["One-time TAX CREDIT in FY24"])).not.toBeNull();
  });
  it("returns null when nothing matches or there are no notes", () => {
    expect(oneOffNote(["Steady grower"])).toBeNull();
    expect(oneOffNote([])).toBeNull();
    expect(oneOffNote(undefined)).toBeNull();
  });
});
