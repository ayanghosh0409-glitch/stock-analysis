import type { Dataset } from "./types";

/**
 * Two dates, because they mean different things. Prices, the 52-week range, market cap and P/E move every week and are
 * refreshed by the Monday job. ROE, ROCE and profit only change when companies report results, so they are as old as the
 * last time the figures were re-sourced from Yahoo. One shared "data as of" date made the second look as fresh as the first.
 */
export type Freshness = { prices: string; fundamentals: string | null };

/** Older files carry only `asOf`, which was the day of the last price refresh, so it stands in for the prices date. */
export function freshnessOf(d: Pick<Dataset, "asOf" | "pricesAsOf" | "fundamentalsAsOf">): Freshness {
  return { prices: d.pricesAsOf ?? d.asOf, fundamentals: d.fundamentalsAsOf ?? null };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-21" as "21 Dec 2026". Read from the text, never through a Date, so the day cannot slip with the time zone. */
export function formatDay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : iso;
}
