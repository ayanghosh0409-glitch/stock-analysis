/**
 * What the sector page's banner says under the sector's name, and which small picture stands beside it (US-22, design board).
 * The board draws three listed sectors (IT, Pharma, FMCG); the others follow the same flat-shape style.
 * A sector built from Yahoo has no picture of its own, so it gets one shared "built" shape and a line that says where it came from.
 */
export type SectorIconKey = "it" | "pharma" | "fmcg" | "auto" | "parts" | "battery" | "built" | "generic";

const KNOWN: Record<string, { icon: SectorIconKey; line: string }> = {
  IT: { icon: "it", line: "Software and services" },
  Pharma: { icon: "pharma", line: "Drugs and healthcare" },
  FMCG: { icon: "fmcg", line: "Everyday consumer goods" },
  Auto: { icon: "auto", line: "Cars, trucks and two-wheelers" },
  "Auto Components": { icon: "parts", line: "Parts for vehicle makers" },
  "Auto Batteries": { icon: "battery", line: "Batteries for vehicles and backup power" },
};

/** The picture and the one-line description for a sector's banner. */
export function sectorBlurb(name: string, built: boolean): { icon: SectorIconKey; line: string } {
  const known = KNOWN[name];
  if (known && !built) return known;
  if (built) return { icon: "built", line: "Built from Yahoo: the ten largest companies on NSE" };
  return { icon: "generic", line: "A sector on your list" };
}
