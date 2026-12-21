"use client";

import { useId, useState } from "react";
import { ALL_STOCKS, OVERVIEW, SECTORS, hashForTab } from "@/lib/route";
import { norm } from "@/lib/sectorMatch";

export type SidebarItem = { name: string; n: number };

/**
 * The logo from the design board: a blue tile with a magnifying glass over three bars and a dashed cut-off line, which is the
 * screen in one picture. Its colours are fixed (it is a brand mark, so it looks the same in both themes). Each copy on a page
 * needs its own clip-path ids, hence useId.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
      <defs>
        <clipPath id={`${id}t`}>
          <rect width="64" height="64" rx="14" />
        </clipPath>
        <clipPath id={`${id}l`}>
          <circle cx="28" cy="27" r="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}t)`}>
        <rect width="64" height="64" fill="#2456e6" />
        <circle cx="52" cy="10" r="26" fill="#3466f0" />
        <circle cx="8" cy="60" r="22" fill="#1d49c4" />
        <g opacity=".2">
          <circle cx="31" cy="31" r="18" fill="#10246b" />
          <path d="M43 43l14 14" stroke="#10246b" strokeWidth="8" strokeLinecap="round" />
        </g>
        <path d="M40 40l14 14" stroke="#1f1915" strokeWidth="8" strokeLinecap="round" />
        <path d="M44 38.5l12 12" stroke="#6f6151" strokeWidth="2" strokeLinecap="round" opacity=".9" />
        <circle cx="28" cy="27" r="14" fill="#f5f2eb" />
        <g clipPath={`url(#${id}l)`}>
          <rect x="19" y="31" width="5.5" height="7" rx="1.5" fill="#c5bcae" />
          <rect x="26" y="28" width="5.5" height="10" rx="1.5" fill="#c5bcae" />
          <rect x="33" y="18" width="5.5" height="20" rx="1.5" fill="#2456e6" />
          <path d="M12 24.5h32" stroke="#1f1915" strokeWidth="1.3" strokeDasharray="3 2.4" strokeLinecap="round" />
        </g>
        <circle cx="28" cy="27" r="14" fill="none" stroke="#1f1915" strokeWidth="3.4" />
        <path d="M19.5 20a10.5 10.5 0 0 1 6-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
        <circle cx="47" cy="14" r="2" fill="#f5f2eb" />
        <path d="M53 22v5M50.5 24.5h5" stroke="#f5f2eb" strokeWidth="1.4" strokeLinecap="round" opacity=".8" />
      </g>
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
