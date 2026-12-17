import type { Db } from "./db";
import { ensureSchema as ensureAccounts } from "./auth";
import { MAX_ADDED } from "./mine";

/**
 * The stocks a signed-in person added to their own dashboard: a company that is not on the site's lists, placed in one of the
 * sectors so it can be compared with its peers. They belong to the account, so a guest or another account never sees them, and
 * they follow the person to any device.
 *
 * Only the ticker and the sector are kept. The figures are read again from the Yahoo cache whenever the dashboard is opened, so
 * nothing a browser sends ever becomes a figure on the page.
 */
export { MAX_ADDED };

/** The person already holds MAX_ADDED stocks. */
export class LimitReached extends Error {
  constructor() {
    super(`You have added ${MAX_ADDED} stocks, which is the most a dashboard holds. Remove one to add another.`);
  }
}

export type Added = { ticker: string; sector: string; addedAt: string };

const SCHEMA = [
  `create table if not exists user_stocks (
     user_id  text not null references users(id) on delete cascade,
     ticker   text not null,
     sector   text not null,
     added_at timestamptz not null default now(),
     primary key (user_id, ticker)
   )`,
];

const ready = new WeakSet<Db>();

export async function ensureSchema(db: Db): Promise<void> {
  if (ready.has(db)) return;
  await ensureAccounts(db); // the table points at users
  for (const sql of SCHEMA) await db.query(sql);
  ready.add(db);
}

type Row = { ticker: string; sector: string; added_at: Date | string };
const toAdded = (r: Row): Added => ({ ticker: r.ticker, sector: r.sector, addedAt: new Date(r.added_at).toISOString() });

/** This person's added stocks, oldest first. */
export async function listMine(db: Db, userId: string): Promise<Added[]> {
  await ensureSchema(db);
  const { rows } = await db.query<Row>(`select ticker, sector, added_at from user_stocks where user_id = $1 order by added_at asc, ticker asc`, [userId]);
  return rows.map(toAdded);
}

/**
 * Adds a stock, or says it is already there. The count and the insert are one statement, so the limit holds for two taps in a
 * row; two requests at the very same instant could still end one over, which costs nothing.
 */
export async function addMine(db: Db, userId: string, ticker: string, sector: string): Promise<{ added: boolean; entry: Added }> {
  await ensureSchema(db);
  const ins = await db.query<Row>(
    `insert into user_stocks (user_id, ticker, sector)
     select $1, $2, $3 where (select count(*) from user_stocks where user_id = $1) < $4
     on conflict (user_id, ticker) do nothing
     returning ticker, sector, added_at`,
    [userId, ticker, sector, MAX_ADDED],
  );
  if (ins.rows[0]) return { added: true, entry: toAdded(ins.rows[0]) };
  const have = await db.query<Row>(`select ticker, sector, added_at from user_stocks where user_id = $1 and ticker = $2`, [userId, ticker]);
  if (have.rows[0]) return { added: false, entry: toAdded(have.rows[0]) };
  throw new LimitReached();
}

/** Takes a stock off this person's dashboard. False when it was not there. */
export async function removeMine(db: Db, userId: string, ticker: string): Promise<boolean> {
  await ensureSchema(db);
  const { rows } = await db.query(`delete from user_stocks where user_id = $1 and ticker = $2 returning ticker`, [userId, ticker]);
  return rows.length > 0;
}

/** Drops this person's stocks placed in a sector the site no longer has (they could never be shown, yet would count toward the limit). */
export async function dropMissingSectors(db: Db, userId: string, sectors: string[]): Promise<number> {
  await ensureSchema(db);
  if (sectors.length === 0) return 0;
  const { rows } = await db.query(`delete from user_stocks where user_id = $1 and sector = any($2::text[]) returning ticker`, [userId, sectors]);
  return rows.length;
}
