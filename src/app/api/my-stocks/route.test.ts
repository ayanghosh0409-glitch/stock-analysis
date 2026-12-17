import { PGlite } from "@electric-sql/pglite";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ensureSchema as ensureAccounts, upsertUser } from "@/lib/auth";
import type { Db } from "@/lib/db";
import { MAX_ADDED, addMine, listMine } from "@/lib/myStocks";

const state = vi.hoisted(() => ({
  db: null as Db | null,
  user: null as { id: string; email: string; name: string | null } | null,
  fetchPreview: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
// The sign-in itself is tested in auth.test.ts and api/auth; here a person is either signed in or a guest.
vi.mock("@/lib/authServer", async (orig) => ({ ...(await orig<typeof import("@/lib/authServer")>()), currentUser: async () => state.user }));
vi.mock("@/lib/yahoo-client", () => {
  class NotIndianListing extends Error {}
  class NothingFound extends Error {}
  class ForeignReporting extends Error {}
  return { NotIndianListing, NothingFound, ForeignReporting, fetchPreview: state.fetchPreview };
});

import { DELETE, GET, POST } from "./route";
import { NothingFound } from "@/lib/yahoo-client";

let pg: PGlite;
let n = 0;
let a: { id: string; email: string; name: string | null };
let b: { id: string; email: string; name: string | null };
const ip = () => `10.7.0.${++n}`;
const call = (method: "GET" | "POST" | "DELETE", url = "http://site.test/api/my-stocks", body?: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(url, {
    method,
    headers: { "x-forwarded-for": ip(), ...(body !== undefined ? { "content-type": "application/json" } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
const post = (body: unknown) => POST(call("POST", undefined, body));

const preview = (ticker: string, name = `${ticker} Ltd`) => ({
  ticker,
  name,
  yahooSector: "Basic Materials",
  yahooIndustry: "Specialty Chemicals",
  suggestedSector: null,
  stock: { name, symbol: ticker.replace(/\.(NS|BO)$/, ""), roe: 0.19, roce: 0.22, profitHistory: [1, 2, 3, 4], notes: [] },
  figures: { roe: 0.19, roce: 0.22 },
  checks: [],
  notes: [],
});
const yahooOk = () => state.fetchPreview.mockImplementation(async (t: string) => preview(t));
const shared = (name: string, symbols: string[]) =>
  pg.query(`insert into shared_sectors (yahoo_name, payload) values ($1, $2::jsonb)`, [name, JSON.stringify({ name, title: name, stocks: symbols.map((s) => ({ symbol: s, name: s })), built: { yahooName: name } })]);

beforeAll(() => {
  pg = new PGlite();
});
afterAll(async () => pg.close());
beforeEach(async () => {
  for (const t of ["user_stocks", "sessions", "users", "shared_sectors", "preview_cache", "entered_figures"]) await pg.query(`drop table if exists ${t}`);
  state.db = { query: async <T>(sql: string, params?: unknown[]) => ({ rows: (await pg.query(sql, params)).rows as T[] }) };
  await ensureAccounts(state.db);
  await pg.query(`create table shared_sectors (yahoo_name text primary key, payload jsonb not null, built_at timestamptz not null default now())`);
  a = await upsertUser(state.db, { sub: "g-a", email: "a@x.test", name: "A" });
  b = await upsertUser(state.db, { sub: "g-b", email: "b@x.test", name: "B" });
  state.user = a;
  state.fetchPreview.mockReset();
  yahooOk();
});

describe("a guest", () => {
  beforeEach(() => {
    state.user = null;
  });
  it("cannot read, add or remove, and nothing is fetched or saved", async () => {
    for (const res of [await GET(call("GET")), await post({ ticker: "STKX.NS", sector: "IT" }), await DELETE(call("DELETE", "http://site.test/api/my-stocks?ticker=STKX.NS"))]) {
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ reason: "sign-in" });
    }
    expect(state.fetchPreview).not.toHaveBeenCalled();
    expect(await listMine(state.db!, a.id)).toEqual([]);
  });
});

describe("POST: adding a stock", () => {
  it("adds it to the signed-in person's dashboard with the figures the server fetched", async () => {
    const res = await post({ ticker: "stkx.ns", sector: "IT" });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({ added: true, max: MAX_ADDED, mine: { ticker: "STKX.NS", sector: "IT", stock: { symbol: "STKX", roe: 0.19 } } });
    expect(await listMine(state.db!, a.id)).toHaveLength(1);
    expect(await listMine(state.db!, b.id)).toEqual([]); // nobody else gets it
    expect(state.fetchPreview).toHaveBeenCalledTimes(1);
    expect((await pg.query("select count(*)::int as n from preview_cache")).rows[0]).toEqual({ n: 1 }); // and the next look-up is free
  });

  it("ignores any figures in the request: only the ticker and the sector count", async () => {
    const body = await (await post({ ticker: "STKX.NS", sector: "IT", stock: { roe: 9.9 }, roe: 9.9 })).json();
    expect(body.mine.stock.roe).toBe(0.19);
  });

  it("says 'already added' with a 200 and does not fetch twice", async () => {
    await post({ ticker: "STKX.NS", sector: "IT" });
    const again = await post({ ticker: "STKX.NS", sector: "Pharma" });
    expect(again.status).toBe(200);
    expect(await again.json()).toMatchObject({ added: false, mine: { sector: "IT" } });
    expect(state.fetchPreview).toHaveBeenCalledTimes(1);
  });

  it("places a stock in a sector built from Yahoo and shared", async () => {
    await shared("Specialty Chemicals", ["AAA", "BBB"]);
    expect((await post({ ticker: "STKX.NS", sector: "Specialty Chemicals" })).status).toBe(201);
  });

  it("refuses a sector the site does not have", async () => {
    const res = await post({ ticker: "STKX.NS", sector: "Made Up" });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ reason: "no-sector" });
    expect(state.fetchPreview).not.toHaveBeenCalled();
  });

  it("refuses a company already on the list, naming where, and saves nothing", async () => {
    const res = await post({ ticker: "TCS.NS", sector: "Pharma" });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ reason: "on-list", sector: "IT" });
    expect(await listMine(state.db!, a.id)).toEqual([]);
    expect(state.fetchPreview).not.toHaveBeenCalled();
  });

  it("also refuses a company a shared sector holds, whichever exchange was asked", async () => {
    await shared("Specialty Chemicals", ["STKX"]);
    const res = await post({ ticker: "STKX.BO", sector: "IT" });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ reason: "on-list", sector: "Specialty Chemicals" });
  });

  it("stops at the limit", async () => {
    for (let i = 0; i < MAX_ADDED; i++) await addMine(state.db!, a.id, `S${i}.NS`, "IT");
    const res = await post({ ticker: "STKX.NS", sector: "IT" });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ reason: "limit", max: MAX_ADDED });
  });

  it("passes on what Yahoo says when it has nothing, and saves nothing", async () => {
    state.fetchPreview.mockRejectedValue(new NothingFound("x"));
    const res = await post({ ticker: "NOPE.NS", sector: "IT" });
    expect(res.status).toBe(404);
    expect(await listMine(state.db!, a.id)).toEqual([]);
  });

  it("rejects what is not a ticker, a missing sector, a body that is not JSON, and a form post", async () => {
    expect((await post({ ticker: "not a ticker", sector: "IT" })).status).toBe(400);
    expect((await post({ ticker: "STKX.NS" })).status).toBe(400);
    expect((await post("{broken")).status).toBe(400);
    expect((await POST(call("POST", undefined, undefined, { "content-type": "text/plain" }))).status).toBe(415);
  });

  it("is limited in how fast it can be asked", async () => {
    const same = { "x-forwarded-for": "10.9.9.9" };
    const send = () => POST(call("POST", undefined, { ticker: "bad", sector: "IT" }, same));
    let last = 0;
    for (let i = 0; i < 45; i++) last = (await send()).status;
    expect(last).toBe(429);
  });
});

describe("GET: the person's stocks", () => {
  it("returns only this account's stocks, with figures from the cache, and calls Yahoo for none", async () => {
    await post({ ticker: "STKX.NS", sector: "IT" });
    state.user = b;
    await post({ ticker: "STKY.NS", sector: "Pharma" });
    state.fetchPreview.mockClear();
    const body = await (await GET(call("GET"))).json();
    expect(body.stocks.map((s: { ticker: string }) => s.ticker)).toEqual(["STKY.NS"]);
    expect(state.fetchPreview).not.toHaveBeenCalled();
  });

  it("refreshes a few stale stocks from Yahoo and shows the older figures for the rest", async () => {
    for (const t of ["A1.NS", "A2.NS", "A3.NS", "A4.NS", "A5.NS"]) await post({ ticker: t, sector: "IT" });
    await pg.query(`update preview_cache set fetched_at = now() - interval '30 days'`);
    state.fetchPreview.mockClear();
    const body = await (await GET(call("GET"))).json();
    expect(body.stocks).toHaveLength(5); // none missing: the two that were not refreshed show their older figures
    expect(state.fetchPreview).toHaveBeenCalledTimes(3);
  });

  it("shows the older figures when Yahoo does not answer", async () => {
    await post({ ticker: "STKX.NS", sector: "IT" });
    await pg.query(`update preview_cache set fetched_at = now() - interval '30 days'`);
    state.fetchPreview.mockRejectedValue(new Error("down"));
    const body = await (await GET(call("GET"))).json();
    expect(body.stocks).toHaveLength(1);
  });

  it("lets go of a stock whose sector has since gone, so it does not count toward the limit", async () => {
    await shared("Specialty Chemicals", ["AAA"]);
    await post({ ticker: "STKX.NS", sector: "Specialty Chemicals" });
    await pg.query("delete from shared_sectors");
    const body = await (await GET(call("GET"))).json();
    expect(body.stocks).toEqual([]);
    expect(await listMine(state.db!, a.id)).toEqual([]);
  });
});

describe("DELETE: removing a stock", () => {
  const del = (t: string) => DELETE(call("DELETE", `http://site.test/api/my-stocks?ticker=${t}`));
  it("removes it from this account only", async () => {
    await post({ ticker: "STKX.NS", sector: "IT" });
    state.user = b;
    expect(await (await del("STKX.NS")).json()).toEqual({ removed: false }); // b has no such stock, and a's is untouched
    state.user = a;
    expect(await (await del("STKX.NS")).json()).toEqual({ removed: true });
    expect(await listMine(state.db!, a.id)).toEqual([]);
  });
  it("can be undone by adding the same stock again", async () => {
    await post({ ticker: "STKX.NS", sector: "IT" });
    await del("STKX.NS");
    expect((await post({ ticker: "STKX.NS", sector: "IT" })).status).toBe(201);
  });
  it("rejects a ticker that is not one", async () => {
    expect((await del("nope nope")).status).toBe(400);
  });
});
