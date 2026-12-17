import { norm } from "./sectorMatch";

/**
 * Where a looked-up company belongs among the sectors the site has, decided from what Yahoo calls it. Pure: the sectors are
 * handed in, so the same answer is given on the page and in the tests.
 *
 *   one     exactly one sector fits: the stock goes there, and the person may still change it
 *   choose  several fit (for example the listed Banking and the built Banks—Regional): the person picks
 *   none    no sector fits: the person is asked to add the sector Yahoo files the company under
 */
export type SectorLike = { name: string; stocks: { length: number }; built?: { kind: "sector" | "industry"; yahooName: string } };
export type YahooPlace = { suggestedSector: string | null; yahooSector: string | null; yahooIndustry: string | null };
export type SectorOption = { name: string; listed: boolean; n: number; suggested: boolean };

export type Placement =
  | { status: "one"; option: SectorOption }
  | { status: "choose"; options: SectorOption[] }
  | { status: "none"; industry: string | null; sector: string | null };

export function placementFor(p: YahooPlace, sectors: SectorLike[]): Placement {
  const industry = p.yahooIndustry ? norm(p.yahooIndustry) : "";
  const sector = p.yahooSector ? norm(p.yahooSector) : "";
  const found: SectorOption[] = [];
  for (const s of sectors) {
    const listedMatch = !s.built && !!p.suggestedSector && s.name === p.suggestedSector;
    const builtMatch =
      !!s.built &&
      ((s.built.kind === "industry" && !!industry && norm(s.built.yahooName) === industry) || (s.built.kind === "sector" && !!sector && norm(s.built.yahooName) === sector));
    if (listedMatch || builtMatch) found.push({ name: s.name, listed: !s.built, n: s.stocks.length, suggested: false });
  }
  // The listed sector first (it is the one a person knows), then the built ones in the order the site holds them.
  found.sort((a, b) => Number(b.listed) - Number(a.listed));
  if (found.length === 0) return { status: "none", industry: p.yahooIndustry, sector: p.yahooSector };
  found[0].suggested = true;
  return found.length === 1 ? { status: "one", option: found[0] } : { status: "choose", options: found };
}
