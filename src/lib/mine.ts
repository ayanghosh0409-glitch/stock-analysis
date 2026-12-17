import type { Sector, Stock } from "./types";

/** How many stocks one account can add. The server enforces it; the page uses it to say so before asking. */
export const MAX_ADDED = 25;

/** What the server sends for one stock this person added: where it is placed, and its figures as of the Yahoo cache. */
export type Mine = { ticker: string; sector: string; addedAt: string; stock: Stock };

export type Placed = { sector: string; stock: Stock; ticker: string };

/**
 * The added stocks that can be shown now: placed in a sector the page has, and not already one of that sector's own stocks (a
 * sector refreshed since could have taken the company in, and it should not appear twice). A company appears once.
 */
export function placeAdded(mine: Mine[], sectors: Pick<Sector, "name" | "stocks">[]): Placed[] {
  const bySector = new Map(sectors.map((s) => [s.name, s]));
  const seen = new Set<string>();
  const out: Placed[] = [];
  for (const m of mine) {
    const sec = bySector.get(m.sector);
    if (!sec || !m?.stock || seen.has(m.stock.symbol)) continue;
    if (sec.stocks.some((x) => x.symbol === m.stock.symbol)) continue;
    seen.add(m.stock.symbol);
    out.push({ sector: sec.name, stock: m.stock, ticker: m.ticker });
  }
  return out;
}

/** The sign-in round trip: where the person was when they asked to add a stock, so the card is there when they come back. */
export const RESUME_KEY = "stock-analysis:resume";
const RESUME_MINUTES = 30;
export type Resume = { query: string; ticker: string; name: string };

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function saveResume(store: Store, r: Resume, now: number = Date.now()): void {
  try {
    store.setItem(RESUME_KEY, JSON.stringify({ ...r, at: now }));
  } catch {}
}

/** The saved card, once: it is removed as it is read, and a card left over from an old visit is ignored. */
export function takeResume(store: Store, now: number = Date.now()): Resume | null {
  try {
    const raw = store.getItem(RESUME_KEY);
    if (!raw) return null;
    store.removeItem(RESUME_KEY);
    const v = JSON.parse(raw) as Partial<Resume> & { at?: number };
    if (typeof v.query !== "string" || typeof v.ticker !== "string" || typeof v.name !== "string" || typeof v.at !== "number") return null;
    if (now - v.at > RESUME_MINUTES * 60_000 || now < v.at) return null;
    return { query: v.query, ticker: v.ticker, name: v.name };
  } catch {
    return null;
  }
}
