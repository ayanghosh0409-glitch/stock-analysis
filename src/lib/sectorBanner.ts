/**
 * What the sector page's banner says under the sector's name, and which small picture stands beside it (US-22, design board).
 * The board draws IT, Pharma, FMCG, Auto, Banking and Airlines; the other listed sectors follow the same flat-shape style.
 * A sector built from Yahoo says where it came from, and has its own picture only when the board draws one (airlines, banks).
 */
export type SectorIconKey = "it" | "pharma" | "fmcg" | "auto" | "parts" | "battery" | "bank" | "airline" | "built" | "generic";

const LISTED: Record<string, { icon: SectorIconKey; line: string }> = {
  IT: { icon: "it", line: "Software and services" },
  Pharma: { icon: "pharma", line: "Drugs and healthcare" },
  FMCG: { icon: "fmcg", line: "Everyday consumer goods" },
  Auto: { icon: "auto", line: "Vehicles and parts" },
  "Auto Components": { icon: "parts", line: "Parts for vehicle makers" },
  "Auto Batteries": { icon: "battery", line: "Batteries for vehicles and backup power" },
  Banking: { icon: "bank", line: "Banks and lenders" },
};

/** A built sector is named by whoever built it (Airlines, Banks, Banking, ...), so a few names are matched loosely. */
function builtIcon(name: string): SectorIconKey {
  const n = name.toLowerCase();
  if (/airline/.test(n)) return "airline";
  if (/^bank/.test(n)) return "bank";
  return "built";
}

/** The picture and the one-line description for a sector's banner. */
export function sectorBlurb(name: string, built: boolean): { icon: SectorIconKey; line: string } {
  if (built) return { icon: builtIcon(name), line: "Built from Yahoo Finance" };
  return LISTED[name] ?? { icon: "generic", line: "A sector on your list" };
}
