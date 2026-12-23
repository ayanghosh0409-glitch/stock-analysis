import type { Consistency, PeerHealth, Verdict } from "@/lib/screen";
import { GROUP_LABEL, groupOf, type GroupKey } from "@/lib/sectorPage";
import { GRADE } from "@/lib/sectorsPage";
import GroupMark from "./GroupMark";

const base = "inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold";

/**
 * The verdict pill. Strong is a filled ink pill, Moderate an outlined one, Near cut-off a dashed one and Skip a pale one, and each
 * carries its own mark, so the four read apart without colour. A Skip within the borderline band of passing is shown as Near cut-off.
 */
const PILL: Record<GroupKey, { background: string; color: string; border: string }> = {
  strong: { background: "var(--v-strong)", color: "var(--v-on-strong)", border: "1px solid var(--v-strong)" },
  moderate: { background: "transparent", color: "var(--text)", border: "1px solid var(--text)" },
  near: { background: "transparent", color: "var(--text)", border: "1px dashed var(--muted)" },
  skip: { background: "transparent", color: "var(--muted)", border: "1px solid var(--line-strong)" },
  na: { background: "transparent", color: "var(--muted)", border: "1px dashed var(--line-strong)" },
};

import { oneOffNote } from "@/lib/oneOff";

export function GroupPill({ group, title }: { group: GroupKey; title?: string }) {
  const { background, color, border } = PILL[group];
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold"
      style={{ background, color, border }}
    >
      <GroupMark group={group} colour={group === "strong" ? "var(--v-on-strong)" : group === "moderate" ? "var(--text)" : undefined} />
      {GROUP_LABEL[group]}
    </span>
  );
}

export function VerdictBadge({ v, borderline = false, points = 2 }: { v: Verdict; borderline?: boolean; points?: number }) {
  const group = groupOf({ verdict: v, borderline });
  return (
    <GroupPill
      group={group}
      title={group === "near" ? `ROE is within ${points} points of the cut-off, so a small data change could flip the verdict.` : undefined}
    />
  );
}

export function PeerBadge({ health }: { health: PeerHealth }) {
  const label = GRADE[health.level];
  const [bg, fg] =
    health.level === "ok"
      ? ["var(--good-bg)", "var(--good)"]
      : health.level === "caution"
        ? ["var(--warn-bg)", "var(--warn)"]
        : ["var(--bad-bg)", "var(--bad)"];
  const title = health.reasons.length
    ? health.reasons.join(". ") + "."
    : `${health.peers} profitable stocks with a compact ROE range.`;
  return (
    <span className={base} style={{ background: bg, color: fg }} title={title}>
      {label}
    </span>
  );
}

/** The profit trend as a plain word, next to its arrows. Ink, except when there is nothing to judge by. */
export function ConsistencyBadge({ c, notes }: { c: Consistency; notes?: readonly string[] }) {
  const oneOff = oneOffNote(notes);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      <span className={`text-[13px] ${c === "Insufficient data" ? "text-muted" : "font-medium"}`}>{c}</span>
      {oneOff && (
        // Words and a symbol, not colour alone, so it reads the same without colour vision.
        <span className="whitespace-nowrap text-[11px] text-muted" title={oneOff} aria-label={`One-off in profit: ${oneOff}`}>
          ⚠ one-off
        </span>
      )}
    </span>
  );
}

/** For a stock that passes but only just: the verdict pill says Strong or Moderate, and this says the call is close. */
export function NearCutoffBadge({ points }: { points: number }) {
  return <GroupPill group="near" title={`ROE is within ${points} points of the cut-off, so a small data change could flip the verdict.`} />;
}
