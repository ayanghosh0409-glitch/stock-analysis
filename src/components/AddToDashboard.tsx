"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MAX_ADDED, saveResume, type Mine } from "@/lib/mine";
import { placementFor, type Placement } from "@/lib/placement";
import type { ListSummary } from "@/lib/sectorMatch";
import type { Sector } from "@/lib/types";
import type { Preview } from "@/lib/yahoo";
import AddedTag from "./AddedTag";
import { useAuth } from "./AuthProvider";
import { addMine, buildSector, findSector } from "./myStocksApi";

export type AddProps = {
  /** Every sector on the page, listed or built. */
  sectors: Sector[];
  /** What this person has added already. */
  mine: Mine[];
  /** Companies the site's own lists hold, by symbol, with the sector that holds them. */
  holders: Map<string, string>;
  /** What was typed in the search, so the card is there again after signing in. */
  query: string;
  onAdded: (m: Mine) => void;
  onRemove: (m: Mine) => void;
  /** A sector was built and is now kept for everyone. */
  onSector: (s: Sector) => void;
  onView: (sector: string, symbol: string) => void;
  onShowMine: () => void;
};

const primary =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-primary bg-primary px-5 text-sm font-semibold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-9";
const quiet =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-sm hover:bg-surface2 focus-visible:outline-2 focus-visible:outline-accent lg:min-h-9";
const link = "inline-flex min-h-11 items-center px-1 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent lg:min-h-9";
const box = "rounded-lg border border-line-strong bg-surface p-3 text-sm";

const NOTE = "Only you will see this stock. It is not starred, and it does not change the sector benchmark.";

type Phase = "idle" | "adding" | "building" | "stocking";
type Alt = { kind: "choose"; options: ListSummary[] } | { kind: "none"; suggestions: ListSummary[]; sectors: string[] } | null;

/**
 * The part of a looked-up company's card that puts it on the person's own dashboard. It works out where the company belongs
 * (lib/placement): in the one sector that fits, in one the person chooses, or in a sector the person is asked to add. Every state
 * says what will happen before it happens and what did happen after.
 *
 * Only the person who adds a stock sees it. The sector, if one has to be built, is built from Yahoo's ten largest companies and kept for
 * everyone, as every built sector is, so the card says so in plain words.
 */
export default function AddToDashboard({
  preview,
  add,
  onPlace,
}: {
  preview: Preview;
  add: AddProps;
  /** Tells the card above which sector the stock is going into, so its verdict compares against that one. */
  onPlace: (sector: string) => void;
}) {
  const auth = useAuth();
  const { sectors, mine, holders, query } = add;
  const symbol = preview.stock.symbol;
  const placement: Placement = placementFor(preview, sectors);
  const suggested = placement.status === "one" ? placement.option.name : placement.status === "choose" ? placement.options.find((o) => o.suggested)!.name : "";

  const [phase, setPhase] = useState<Phase>("idle");
  const [choice, setChoice] = useState(suggested);
  const [changing, setChanging] = useState(false);
  const [asking, setAsking] = useState(true);
  const [name, setName] = useState(placement.status === "none" ? (placement.industry ?? placement.sector ?? "") : "");
  const [alt, setAlt] = useState<Alt>(null);
  const [error, setError] = useState<{ message: string; retry?: () => void } | null>(null);
  const [full, setFull] = useState<string | null>(null); // the sector that could not be added because the site holds the most it can
  const [fullChoice, setFullChoice] = useState("");
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [heldBy, setHeldBy] = useState<string | null>(null); // a sector that held the company all along, found when the server said so
  const ids = { name: useId(), choice: useId(), change: useId(), full: useId() };
  const [viaBuild, setViaBuild] = useState(false); // the add began by building a sector, so the waiting box lists those steps
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);

  const mineHere = mine.find((m) => m.stock.symbol === symbol);
  const holder = holders.get(symbol) ?? heldBy;
  const busy = phase !== "idle";
  const guest = auth.status === "ready" && !auth.user;
  const atLimit = mine.length >= MAX_ADDED && !mineHere;
  // The choice made so far, if it is still a sector that fits (the page may have gained sectors since); otherwise the suggestion.
  const valid = placement.status === "choose" ? placement.options.some((o) => o.name === choice) : sectors.some((s) => s.name === choice);
  const chosen = (changing || placement.status === "choose") && valid ? choice : suggested;

  // The verdict above compares against the sector the stock will be placed in, so it starts on the suggestion (and follows it when a
  // new sector has just been built for the stock). Picking another sector, here or in the compare list, still overrides it.
  useEffect(() => {
    if (suggested) onPlace(suggested);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new suggestion moves the comparison; onPlace is a state setter
  }, [suggested]);

  const pick = (s: string) => {
    setChoice(s);
    onPlace(s);
  };

  const finish = async (sector: string): Promise<boolean> => {
    setPhase((p) => (p === "building" ? "stocking" : "adding"));
    setError(null);
    const r = await addMine(preview.ticker, sector);
    if (!live.current) return false;
    if (r.ok) {
      add.onAdded(r.mine);
      setJustAdded(r.mine.ticker);
      setPhase("idle");
      return true;
    }
    setPhase("idle");
    if (r.status === 401) {
      void auth.refresh();
      setError({ message: "Your session has ended. Sign in and add it again." });
    } else if (r.reason === "on-list" && r.sector) setHeldBy(r.sector);
    else if (r.reason === "limit") setError({ message: `You have added ${MAX_ADDED} stocks. Remove one to add another.` });
    else setError({ message: r.error, retry: () => void finish(sector) });
    return false;
  };

  const onAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (auth.status === "loading") return;
    if (guest) {
      saveResume(window.sessionStorage, { query, ticker: preview.ticker, name: preview.name });
      auth.ask(e.currentTarget, "add a stock", "Added stocks belong to your account, so they follow you to any device. You can keep looking at the preview.");
      return;
    }
    setViaBuild(false);
    void finish(chosen);
  };

  // "No matching sector": check the name against Yahoo's lists, build the sector (or reuse the one the site has), then add the stock to it.
  const addSectorAndStock = async () => {
    const q = name.trim();
    if (q.length < 2) return setError({ message: "Type at least 2 characters of a sector or industry." });
    setError(null);
    setAlt(null);
    setViaBuild(true);
    setPhase("building");
    const r = await findSector(q);
    if (!live.current) return;
    if (!r.ok) {
      setPhase("idle");
      return setError({ message: r.error, retry: () => void addSectorAndStock() });
    }
    const f = r.found;
    if (f.status === "choose") return void (setPhase("idle"), setAlt({ kind: "choose", options: f.options }));
    if (f.status === "none") return void (setPhase("idle"), setAlt({ kind: "none", suggestions: f.suggestions, sectors: f.sectors }));
    if (f.status === "unavailable") {
      setPhase("idle");
      return setError({ message: "The sector lists have not been fetched yet. They are refreshed every Monday." });
    }
    const have = sectors.find((s) => s.built?.yahooName === f.list.name);
    if (have) return void (await finish(have.name));
    const b = await buildSector(f.list.name);
    if (!live.current) return;
    if (!b.ok) {
      setPhase("idle");
      if (b.status === 401) {
        void auth.refresh();
        return setError({ message: "Your session has ended. Sign in and add it again." });
      }
      if (b.reason === "full") return void (setFull(f.list.name), setFullChoice(suggested || sectors[0]?.name || ""));
      return setError({ message: `The sector could not be built. Nothing was added. ${b.error}`, retry: () => void addSectorAndStock() });
    }
    add.onSector(b.sector);
    onPlace(b.sector.name);
    await finish(b.sector.name);
  };

  // ---- the states ----------------------------------------------------------------------------------------------------

  if (holder) {
    return (
      <div className="mt-4 space-y-3" role="status">
        <div className={`${box} bg-surface2`}>
          <b>Already on the list.</b> {preview.name} is in {holder} for everyone.
        </div>
        <button type="button" onClick={() => add.onView(holder, symbol)} className={quiet}>
          Already on the list, show it
        </button>
      </div>
    );
  }

  if (mineHere && justAdded === mineHere.ticker) {
    return (
      <div className="mt-4 space-y-3" role="status">
        <div className={`${box} flex items-start gap-2 bg-surface2`}>
          <span aria-hidden="true" className="font-semibold" style={{ color: "var(--good)" }}>
            ✓
          </span>
          <span>
            Added to <b>{mineHere.sector}</b>. It now appears in the sector table, ranked beside its peers.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <AddedTag />
          <button type="button" onClick={() => add.onView(mineHere.sector, symbol)} className={link}>
            View in sector →
          </button>
          <button type="button" onClick={() => add.onRemove(mineHere)} className={link}>
            Remove
          </button>
        </div>
      </div>
    );
  }

  if (mineHere) {
    return (
      <div className="mt-4 space-y-3" role="status">
        <div className={`${box} bg-surface2`}>
          <b>Already on your dashboard</b>, in {mineHere.sector}.
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button type="button" onClick={() => add.onView(mineHere.sector, symbol)} className={quiet}>
            Show it
          </button>
          <button type="button" onClick={() => add.onRemove(mineHere)} className={link}>
            Remove
          </button>
        </div>
      </div>
    );
  }

  if (viaBuild && busy) {
    const step = phase === "building" ? 0 : 2;
    const steps = ["Reading Yahoo’s ten largest companies", "Screening them against each other", `Adding ${preview.name} to your dashboard`];
    return (
      <div className="mt-4 space-y-3" role="status" aria-live="polite">
        <div className={`${box} bg-surface2`}>
          <b>Building “{name.trim()}”</b>
          <br />
          This takes some seconds. Please keep this open.
          <ol className="mt-2 space-y-1">
            {steps.map((t, i) => (
              <li key={t} className={i > step ? "text-muted" : ""}>
                <span aria-hidden="true">{i < step ? "✓" : i === step ? "●" : "○"}</span> {t}
                <span className="sr-only">{i < step ? " (done)" : i === step ? " (now)" : " (next)"}</span>
              </li>
            ))}
          </ol>
        </div>
        <button type="button" disabled className={primary}>
          Adding…
        </button>
      </div>
    );
  }

  if (full) {
    return (
      <div className="mt-4 space-y-3">
        <div role="alert" className={`${box} bg-surface2`}>
          <b>“{full}” cannot be added.</b> The site already holds its maximum of 40 shared sectors.
        </div>
        <p className="text-sm font-semibold">Place the stock in an existing sector instead</p>
        <label htmlFor={ids.full} className="sr-only">
          Sector
        </label>
        <select id={ids.full} value={fullChoice} onChange={(e) => (setFullChoice(e.target.value), onPlace(e.target.value))} className="min-h-11 w-full max-w-sm rounded-lg border border-line-strong bg-surface px-3 text-sm lg:min-h-9">
          {sectors.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name} · {s.built ? "Built from Yahoo" : "Listed"} · {s.stocks.length} stocks
            </option>
          ))}
        </select>
        <div>
          <button type="button" disabled={busy || !fullChoice || guest} onClick={() => void (setFull(null), finish(fullChoice))} className={primary}>
            Add to chosen sector
          </button>
        </div>
        <p className="text-xs text-muted">{NOTE}</p>
      </div>
    );
  }

  const noteLine = <p className="text-xs text-muted">{NOTE}</p>;
  const button = (
    <button type="button" aria-disabled={busy || atLimit || auth.status === "loading"} disabled={busy || atLimit} onClick={onAdd} className={primary}>
      {phase === "adding" ? "Adding…" : "Add to my dashboard"}
    </button>
  );
  const problem = error && (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm" style={{ color: "var(--bad)" }}>
      <span>{error.message}</span>
      {error.retry && (
        <button type="button" onClick={error.retry} className={`${quiet} text-ink`}>
          Try again
        </button>
      )}
    </div>
  );

  if (placement.status === "none") {
    return (
      <div className="mt-4 space-y-3">
        {!asking ? (
          <>
            {/* After Cancel the button asks the question again; there is no sector to add the stock to until the person says yes. */}
            <button type="button" aria-disabled={atLimit} disabled={atLimit} onClick={() => setAsking(true)} className={primary}>
              Add to my dashboard
            </button>
            {problem}
          </>
        ) : (
          <>
            <div className={`${box} bg-surface2`}>
              Yahoo calls this company <b>{[preview.yahooSector, preview.yahooIndustry].filter(Boolean).join(" · ") || "(no sector given)"}</b>. No sector on the site matches.
            </div>
            <p className="text-sm font-semibold">Add the sector “{name.trim() || "…"}”?</p>
            <div>
              <label htmlFor={ids.name} className="mb-1 block text-xs text-muted">
                Sector name (edit it, or pick one of Yahoo’s industries)
              </label>
              <input
                id={ids.name}
                list={`${ids.name}-list`}
                value={name}
                onChange={(e) => (setName(e.target.value), setAlt(null))}
                maxLength={40}
                autoComplete="off"
                className="min-h-11 w-full max-w-sm rounded-lg border border-line-strong bg-surface px-3 text-sm lg:min-h-9"
              />
              <datalist id={`${ids.name}-list`}>
                {[preview.yahooIndustry, preview.yahooSector].filter((x): x is string => !!x).map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </div>
            {alt && (
              <div role="status" className="text-sm">
                <p className="mb-2 text-muted">
                  {alt.kind === "choose"
                    ? <>“{name.trim()}” matches more than one. Pick one:</>
                    : alt.suggestions.length > 0
                      ? <>No sector or industry called “{name.trim()}”. Did you mean:</>
                      : <>No sector or industry called “{name.trim()}”, and nothing close. Yahoo’s sectors are:</>}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(alt.kind === "choose" ? alt.options.map((o) => o.name) : alt.suggestions.length > 0 ? alt.suggestions.map((o) => o.name) : alt.sectors).map((n) => (
                    <button key={n} type="button" onClick={() => (setName(n), setAlt(null))} className={quiet}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>The sector is built from Yahoo’s ten largest companies in it.</li>
              <li>The sector is visible to everyone.</li>
              <li>Your stock is visible only to you.</li>
            </ul>
            {atLimit && <p role="alert" className="text-sm" style={{ color: "var(--bad)" }}>You have added {MAX_ADDED} stocks. Remove one to add another.</p>}
            {problem}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy || atLimit}
                onClick={(e) => {
                  if (auth.status === "loading") return;
                  if (guest) {
                    saveResume(window.sessionStorage, { query, ticker: preview.ticker, name: preview.name });
                    auth.ask(e.currentTarget, "add a stock", "Added stocks belong to your account, so they follow you to any device. You can keep looking at the preview.");
                    return;
                  }
                  void addSectorAndStock();
                }}
                className={primary}
              >
                Add sector and stock
              </button>
              <button type="button" onClick={() => (setAsking(false), setAlt(null), setError(null))} className={quiet}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  const options = placement.status === "choose" ? placement.options : null;
  return (
    <div className="mt-4 space-y-3">
      {options ? (
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">More than one sector fits. Choose one</legend>
          <div className="space-y-1">
            {options.map((o) => (
              <label key={o.name} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line-strong px-3 py-1.5 text-sm hover:bg-surface2 lg:min-h-9">
                <input type="radio" name={ids.choice} value={o.name} checked={choice === o.name} onChange={() => pick(o.name)} className="size-4 accent-[var(--primary)]" />
                <span>
                  <span className="font-medium">{o.name}</span>
                  <span className="block text-xs text-muted">
                    {o.listed ? "Listed" : "Built from Yahoo"} · {o.n} stocks{o.suggested ? " · suggested" : ""}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : changing ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor={ids.change}>Place it in</label>
          <select id={ids.change} value={choice} onChange={(e) => pick(e.target.value)} className="min-h-11 rounded-lg border border-line-strong bg-surface px-3 text-sm lg:min-h-9">
            {sectors.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => (setChanging(false), pick(suggested))} className={link}>
            Use the suggested one
          </button>
        </div>
      ) : (
        <p className="flex flex-wrap items-center gap-x-3 text-sm">
          <span>
            Will be placed in <b>{suggested}</b>
          </span>
          <button
            type="button"
            onClick={() => (setChanging(true), setChoice(suggested))}
            className={link}
          >
            Change
          </button>
        </p>
      )}
      {atLimit ? (
        <div className="space-y-2">
          <div role="alert" className={`${box} bg-surface2`}>
            <b>You have added {MAX_ADDED} stocks.</b> Remove one to add another.
          </div>
          {button}
          <div>
            <button type="button" onClick={add.onShowMine} className={link}>
              Show my added stocks →
            </button>
          </div>
        </div>
      ) : (
        <>
          {button}
          {problem}
          {noteLine}
        </>
      )}
    </div>
  );
}
