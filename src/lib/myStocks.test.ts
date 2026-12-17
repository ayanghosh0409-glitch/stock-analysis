import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ensureSchema as ensureAccounts, upsertUser } from "./auth";
import type { Db } from "./db";
import { LimitReached, MAX_ADDED, addMine, dropMissingSectors, listMine, removeMine } from "./myStocks";

let pg: PGlite;
let db: Db;
let a: string;
let b: string;
const mk = (): Db => ({ query: async <T>(sql: string, params?: unknown[]) => ({ rows: (await pg.query(sql, params)).rows as T[] }) });

beforeAll(() => {
  pg = new PGlite();
});
afterAll(async () => pg.close());
beforeEach(async () => {
  await pg.query("drop table if exists user_stocks");
  await pg.query("drop table if exists sessions");
  await pg.query("drop table if exists users");
  db = mk(); // a fresh Db makes ensureSchema create the tables again
  await ensureAccounts(db);
  a = (await upsertUser(db, { sub: "g-a", email: "a@x.test", name: "A" })).id;
  b = (await upsertUser(db, { sub: "g-b", email: "b@x.test", name: "B" })).id;
});

describe("added stocks", () => {
  it("is empty to begin with", async () => {
    expect(await listMine(db, a)).toEqual([]);
  });

  it("keeps a stock against the account, with its sector and when it was added", async () => {
    const r = await addMine(db, a, "STKX.NS", "Banking");
    expect(r.added).toBe(true);
    expect(r.entry).toMatchObject({ ticker: "STKX.NS", sector: "Banking" });
    expect(Math.abs(Date.now() - Date.parse(r.entry.addedAt))).toBeLessThan(10_000);
    expect(await listMine(db, a)).toEqual([r.entry]);
  });

  it("never shows one account's stocks to another", async () => {
    await addMine(db, a, "STKX.NS", "Banking");
    expect(await listMine(db, b)).toEqual([]);
    expect(await removeMine(db, b, "STKX.NS")).toBe(false); // b cannot take a's stock away
    expect(await listMine(db, a)).toHaveLength(1);
  });

  it("says so when the stock is already there, and keeps where it was placed", async () => {
    await addMine(db, a, "STKX.NS", "Banking");
    const again = await addMine(db, a, "STKX.NS", "IT");
    expect(again.added).toBe(false);
    expect(again.entry.sector).toBe("Banking");
    expect(await listMine(db, a)).toHaveLength(1);
  });

  it("lists oldest first", async () => {
    await addMine(db, a, "BBB.NS", "IT");
    await pg.query(`update user_stocks set added_at = now() - interval '1 day' where ticker = 'BBB.NS'`);
    await addMine(db, a, "AAA.NS", "IT");
    expect((await listMine(db, a)).map((x) => x.ticker)).toEqual(["BBB.NS", "AAA.NS"]);
  });

  it("stops at the limit, but still answers 'already there' and still lets another account add", async () => {
    for (let i = 0; i < MAX_ADDED; i++) await addMine(db, a, `S${i}.NS`, "IT");
    await expect(addMine(db, a, "ONEMORE.NS", "IT")).rejects.toBeInstanceOf(LimitReached);
    expect((await addMine(db, a, "S3.NS", "IT")).added).toBe(false);
    expect((await addMine(db, b, "ONEMORE.NS", "IT")).added).toBe(true);
    expect(await listMine(db, a)).toHaveLength(MAX_ADDED);
  });

  it("makes room when one is removed", async () => {
    for (let i = 0; i < MAX_ADDED; i++) await addMine(db, a, `S${i}.NS`, "IT");
    expect(await removeMine(db, a, "S0.NS")).toBe(true);
    expect(await removeMine(db, a, "S0.NS")).toBe(false);
    expect((await addMine(db, a, "NEW.NS", "IT")).added).toBe(true);
  });

  it("goes when the account goes", async () => {
    await addMine(db, a, "STKX.NS", "Banking");
    await pg.query("delete from users where id = $1", [a]);
    expect((await pg.query("select count(*)::int as n from user_stocks")).rows[0]).toEqual({ n: 0 });
  });

  it("lets go of stocks placed in sectors that no longer exist, for this account only", async () => {
    await addMine(db, a, "A1.NS", "Gone");
    await addMine(db, a, "A2.NS", "IT");
    await addMine(db, b, "B1.NS", "Gone");
    expect(await dropMissingSectors(db, a, ["Gone"])).toBe(1);
    expect(await dropMissingSectors(db, a, [])).toBe(0);
    expect((await listMine(db, a)).map((x) => x.ticker)).toEqual(["A2.NS"]);
    expect(await listMine(db, b)).toHaveLength(1);
  });
});
