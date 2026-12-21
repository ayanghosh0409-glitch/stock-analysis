import { benchmarkFor, verdict } from "./screen";
import type { Sector } from "./types";

export type SectorHighlight = { name: string; strong: number };

/**
 * The sectors with the most Strong picks, for the chips on the sign-in page's ink panel (design board, US-22).
 * Each stock is judged the same way as everywhere else: against its sector peers, never against itself. Only the listed sectors
 * count, because this page is built once for everyone and cannot know which sectors visitors have built.
 * Ties go to the sector whose name comes first, so the order never changes between builds.
 */
export function topSectorsByStrong(sectors: Sector[], n = 3): SectorHighlight[] {
  return sectors
    .map((sec) => ({ name: sec.name, strong: sec.stocks.filter((s) => verdict(s, benchmarkFor(s, sec.stocks)) === "CONSIDER – Strong").length }))
    .filter((h) => h.strong > 0)
    .sort((a, b) => b.strong - a.strong || a.name.localeCompare(b.name))
    .slice(0, n);
}

/** "24 Strong picks", "1 Strong pick". */
export const strongLabel = (n: number): string => `${n} Strong pick${n === 1 ? "" : "s"}`;
