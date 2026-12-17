import type { NextRequest } from "next/server";
import { currentUser, signInRequired } from "@/lib/authServer";
import { getDb } from "@/lib/db";
import { LimitReached, MAX_ADDED, addMine, dropMissingSectors, listMine, removeMine } from "@/lib/myStocks";
import { freshPreview, loadMine, sectorExists, sectorHolding, stockOf, toMine } from "@/lib/myStocksServer";
import { callerKey, createLimiter } from "@/lib/rateLimit";
import { cleanTicker } from "@/lib/yahoo";
import { describeYahooError } from "@/lib/yahooErrors";

// The stocks a signed-in person added to their own dashboard. Everything here belongs to the account: a guest is refused (401), and
// one account can never read or change another's.
//
//   GET     the person's added stocks, with their figures
//   POST    { ticker, sector } adds one. The server fetches the figures itself; nothing the browser sends becomes a figure
//   DELETE  ?ticker=  takes one off the dashboard
export const maxDuration = 30;

const allow = createLimiter(40, 60_000);
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const SYMBOL = (ticker: string) => ticker.replace(/\.(NS|BO)$/, "");

export async function GET(req: NextRequest) {
  if (!allow(callerKey(req.headers))) return json({ error: "Too many requests. Try again in a minute." }, 429);
  const user = await currentUser(req);
  if (!user) return signInRequired("see the stocks you added");
  const db = getDb();
  if (!db) return json({ stocks: [], max: MAX_ADDED });
  try {
    let entries = await listMine(db, user.id);
    // A sector the site no longer has can never be shown, yet would count toward the limit: let those stocks go.
    const gone: string[] = [];
    for (const name of new Set(entries.map((e) => e.sector))) if (!(await sectorExists(db, name))) gone.push(name);
    if (gone.length) {
      await dropMissingSectors(db, user.id, gone);
      entries = entries.filter((e) => !gone.includes(e.sector));
    }
    return json({ stocks: await loadMine(db, entries), max: MAX_ADDED });
  } catch (e) {
    console.error("[my-stocks] read failed:", e instanceof Error ? e.message : e);
    return json({ error: "Your added stocks could not be loaded. Try again in a moment." }, 502);
  }
}

export async function POST(req: NextRequest) {
  // A browser form on another site cannot send JSON without our consent, so requiring it blocks cross-site posts.
  if (!req.headers.get("content-type")?.includes("application/json")) return json({ error: "Send JSON." }, 415);
  if (!allow(callerKey(req.headers))) return json({ error: "Too many requests. Try again in a minute." }, 429);
  const user = await currentUser(req);
  if (!user) return signInRequired("add a stock");
  const body = (await req.json().catch(() => null)) as { ticker?: unknown; sector?: unknown } | null;
  const ticker = cleanTicker(body?.ticker);
  const sector = typeof body?.sector === "string" ? body.sector.trim() : "";
  if (!ticker) return json({ error: "That is not an NSE or BSE ticker (for example HDFCBANK.NS)." }, 400);
  if (!sector || sector.length > 120) return json({ error: "Choose a sector for the stock." }, 400);
  const db = getDb();
  if (!db) return json({ error: "Adding a stock needs the shared database, which is not set up here." }, 503);

  try {
    if (!(await sectorExists(db, sector))) return json({ error: "That sector is not on the site.", reason: "no-sector" }, 400);
    const holder = await sectorHolding(db, SYMBOL(ticker));
    if (holder) return json({ error: `That company is already on the list, in ${holder}, for everyone.`, reason: "on-list", sector: holder }, 409);
    let preview;
    try {
      preview = await freshPreview(db, ticker);
    } catch (e) {
      const d = describeYahooError(e);
      return json({ error: d.message }, d.status);
    }
    const { added, entry } = await addMine(db, user.id, preview.ticker, sector);
    return json({ added, mine: toMine(entry, preview, await stockOf(db, preview)), max: MAX_ADDED }, added ? 201 : 200);
  } catch (e) {
    if (e instanceof LimitReached) return json({ error: e.message, reason: "limit", max: MAX_ADDED }, 409);
    console.error("[my-stocks] add failed:", e instanceof Error ? e.message : e);
    return json({ error: "The stock could not be added. Try again in a moment." }, 502);
  }
}

export async function DELETE(req: NextRequest) {
  if (!allow(callerKey(req.headers))) return json({ error: "Too many requests. Try again in a minute." }, 429);
  const user = await currentUser(req);
  if (!user) return signInRequired("remove a stock");
  const ticker = cleanTicker(req.nextUrl.searchParams.get("ticker"));
  if (!ticker) return json({ error: "That is not an NSE or BSE ticker." }, 400);
  const db = getDb();
  if (!db) return json({ error: "Not available here." }, 503);
  try {
    return json({ removed: await removeMine(db, user.id, ticker) });
  } catch (e) {
    console.error("[my-stocks] remove failed:", e instanceof Error ? e.message : e);
    return json({ error: "The stock could not be removed. Try again in a moment." }, 502);
  }
}
