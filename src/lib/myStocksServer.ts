import stocks from "../../data/stocks.json";
import { toStock } from "./builtSector";
import type { Db } from "./db";
import { applyEntered, enteredFor } from "./figures";
import type { Mine } from "./mine";
import { readPreview, savePreview } from "./previewCache";
import type { Added } from "./myStocks";
import type { Stock } from "./types";
import type { Preview } from "./yahoo";
import { fetchPreview } from "./yahoo-client";

/**
 * The server's side of "my added stocks": what counts as a sector the site has, whether a company is already on the site's lists,
 * and a stock's figures from the Yahoo cache. Server-side only; the routes call these so the checks are the same everywhere.
 */
export const LISTED = stocks.sectors.map((s) => s.name);

/** True when the site has a sector of this name: one of the listed sectors, or a sector built from Yahoo and shared. */
export async function sectorExists(db: Db, name: string): Promise<boolean> {
  if (LISTED.includes(name)) return true;
  const { rows } = await db.query(`select 1 from shared_sectors where payload->>'name' = $1 limit 1`, [name]).catch(() => ({ rows: [] }));
  return rows.length > 0;
}

/** The sector that already holds this company for everyone (listed, or a shared built sector), or null. `symbol` has no .NS or .BO. */
export async function sectorHolding(db: Db, symbol: string): Promise<string | null> {
  for (const s of stocks.sectors) if (s.stocks.some((x) => x.symbol === symbol)) return s.name;
  const { rows } = await db
    .query<{ name: string }>(`select payload->>'name' as name from shared_sectors where payload->'stocks' @> $1::jsonb order by built_at asc limit 1`, [JSON.stringify([{ symbol }])])
    .catch(() => ({ rows: [] as { name: string }[] }));
  return rows[0]?.name ?? null;
}

/** The company's figures: from the cache when fresh, else from Yahoo (and then cached). Throws what Yahoo throws. */
export async function freshPreview(db: Db, ticker: string): Promise<Preview> {
  try {
    const hit = await readPreview(db, ticker);
    if (hit) return hit.preview;
  } catch (e) {
    console.error(`[my-stocks] cache read failed for ${ticker}: ${e instanceof Error ? e.message : e}`);
  }
  const preview = await fetchPreview(ticker, LISTED);
  await savePreview(db, preview).catch((e) => console.error(`[my-stocks] cache write failed for ${ticker}: ${e instanceof Error ? e.message : e}`));
  return preview;
}

/** What the page shows for the stock: Yahoo's figures plus any entered by visitors where Yahoo had none, with ROCE left out for lenders. */
export async function stockOf(db: Db, preview: Preview): Promise<Stock> {
  const entered = await enteredFor(db, preview.ticker).catch(() => undefined);
  return toStock(applyEntered(preview, entered));
}

export const toMine = (entry: Added, preview: Preview, stock: Stock): Mine => ({ ticker: preview.ticker, sector: entry.sector, addedAt: entry.addedAt, stock });

/** How many stocks one request may fetch from Yahoo to refresh figures older than a week. The rest show their older figures this time. */
export const REFRESH_BUDGET = 3;
const STALE_DAYS = 3650;

/**
 * The figures for each of the person's stocks. Fresh cache first; a stock whose cache has gone stale is fetched again, a few per
 * request; if Yahoo fails or the budget is spent the older figures are shown rather than none. A stock with nothing stored and no
 * answer from Yahoo is left out for now (it stays on the person's list).
 */
export async function loadMine(db: Db, entries: Added[], budget: number = REFRESH_BUDGET): Promise<Mine[]> {
  const out: Mine[] = [];
  let left = budget;
  for (const e of entries) {
    let preview: Preview | null = null;
    try {
      preview = (await readPreview(db, e.ticker))?.preview ?? null;
    } catch {}
    if (!preview && left > 0) {
      left--;
      try {
        preview = await fetchPreview(e.ticker, LISTED);
        await savePreview(db, preview).catch(() => {});
      } catch (err) {
        console.error(`[my-stocks] refresh failed for ${e.ticker}: ${err instanceof Error ? err.message : err}`);
      }
    }
    if (!preview) {
      try {
        preview = (await readPreview(db, e.ticker, STALE_DAYS))?.preview ?? null;
      } catch {}
    }
    if (!preview) continue;
    out.push(toMine(e, preview, await stockOf(db, preview)));
  }
  return out;
}
