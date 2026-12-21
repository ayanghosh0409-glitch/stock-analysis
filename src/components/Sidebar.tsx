"use client";

import { useId, useState } from "react";
import { ALL_STOCKS, OVERVIEW, SECTORS, hashForTab } from "@/lib/route";
import { norm } from "@/lib/sectorMatch";

export type SidebarItem = { name: string; n: number };

/** The mark from the design board: ink tile, a blue dot, two paper bars and a quarter disc. Drawn here so it follows the page in both themes. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
      <rect width="32" height="32" rx="6" fill="#1f1915" />
      <circle cx="10" cy="10" r="5" fill="#2456e6" />
      <path d="M16 16h12a12 12 0 0 1-12 12z" fill="#c5bcae" />
      <rect x="18" y="5" width="3" height="9" fill="#f5f2eb" />
      <rect x="23" y="5" width="3" height="9" fill="#f5f2eb" />
    </svg>
  );
}

const link = (active: boolean) =>
  `flex min-h-11 items-center gap-2 rounded-lg px-3 py-1.5 text-[15px] hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent lg:min-h-10 ${
    active ? "bg-surface font-bold shadow-[inset_3px_0_0_var(--accent)]" : ""
  }`;
const group = "px-3 pb-1 pt-5 text-[11px] font-bold uppercase tracking-[0.09em] text-muted";
const MAX_MATCHES = 6;

/**
 * The menu down the left of every page. It stays the same length however many sectors the site holds: the four fixed
 * pages, the sectors this visitor pinned, the sectors most recently built from Yahoo, and a link to the Sectors page, which
 * lists the rest. The filter box looks through every sector, so any of them is one step away. Every entry is a real link,
 * shows how many stocks it holds, and the current page is marked. `onNavigate` lets the caller close a phone drawer.
 */
export default function Sidebar({
  label,
  active,
  total,
  all,
  pinned,
  recent,
  onNavigate,
}: {
  label: string;
  active: string;
  /** Stocks on the site, each counted once. */
  total: number;
  /** Every sector, for the count, the filter box and the link to the Sectors page. */
  all: SidebarItem[];
  pinned: SidebarItem[];
  recent: SidebarItem[];
  onNavigate?: () => void;
}) {
  const [filter, setFilter] = useState("");
  const filterId = useId();
  const tokens = norm(filter).split(" ").filter(Boolean);
  const matches = tokens.length ? all.filter((s) => tokens.every((t) => norm(s.name).includes(t))) : [];

  const item = (name: string, n?: number, tab: string = name) => (
    <li key={name}>
      <a href={hashForTab(tab)} aria-current={active === tab ? "page" : undefined} onClick={onNavigate} className={link(active === tab)}>
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {n != null && <span className="num text-xs font-normal text-muted">{n}</span>}
      </a>
    </li>
  );

  return (
    <nav aria-label={label} className="flex flex-col">
      <a href={hashForTab(OVERVIEW)} onClick={onNavigate} className="mb-3 flex min-h-11 items-center gap-2.5 rounded-lg px-1.5 font-display text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-accent">
        <LogoMark />
        Stock Analysis
      </a>
      <ul className="space-y-0.5">
        {item(OVERVIEW)}
        {item(ALL_STOCKS, total)}
        {item(SECTORS, all.length)}
      </ul>

      <h2 className={group}>{tokens.length ? "Matching sectors" : "Pinned sectors"}</h2>
      <div className="px-1 pb-2">
        <label className="sr-only" htmlFor={filterId}>
          Filter sectors
        </label>
        <input
          id={filterId}
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter sectors"
          autoComplete="off"
          className="min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent lg:min-h-0"
        />
      </div>

      {tokens.length ? (
        <>
          <ul className="space-y-0.5">{matches.slice(0, MAX_MATCHES).map((s) => item(s.name, s.n))}</ul>
          {matches.length === 0 && <p className="px-3 py-1 text-xs text-muted">No sector matches.</p>}
          {matches.length > MAX_MATCHES && (
            <p className="px-3 py-1 text-xs text-muted">
              {MAX_MATCHES} of {matches.length} shown. Narrow the words, or{" "}
              <a href={hashForTab(SECTORS)} onClick={onNavigate} className="font-medium text-accent hover:underline">
                see all sectors
              </a>
              .
            </p>
          )}
        </>
      ) : (
        <>
          <ul className="space-y-0.5">{pinned.map((s) => item(s.name, s.n))}</ul>
          {pinned.length === 0 && <p className="px-3 py-1 text-xs text-muted">Pin a sector on the Sectors page to keep it here.</p>}

          {recent.length > 0 && (
            <>
              <h2 className={group}>Recently built</h2>
              <ul className="space-y-0.5">{recent.map((s) => item(s.name, s.n))}</ul>
            </>
          )}
        </>
      )}

      <a
        href={hashForTab(SECTORS)}
        onClick={onNavigate}
        className="mt-2 flex min-h-11 items-center rounded-lg px-3 py-1.5 text-[13px] font-bold text-accent underline underline-offset-2 hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent lg:min-h-9"
      >
        All sectors ({all.length}) →
      </a>
    </nav>
  );
}
