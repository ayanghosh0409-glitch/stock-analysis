import type { ListSummary } from "@/lib/sectorMatch";
import type { Mine } from "@/lib/mine";
import type { Sector } from "@/lib/types";

/** The browser's side of the added-stocks routes. Each call says what went wrong in words the page can show as it is. */
export type Failure = { ok: false; status: number; error: string; reason?: string; sector?: string };

const SOMETHING = "Something went wrong. Try again.";
const OFFLINE = "Could not reach the site. Check your connection and try again.";

async function send<T>(url: string, init?: RequestInit): Promise<({ ok: true } & T) | Failure> {
  try {
    const res = await fetch(url, { cache: "no-store", ...init });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: res.status, error: typeof body?.error === "string" ? body.error : SOMETHING, reason: body?.reason, sector: body?.sector };
    return { ok: true, ...body };
  } catch {
    return { ok: false, status: 0, error: OFFLINE };
  }
}

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const listMine = (signal?: AbortSignal) => send<{ stocks: Mine[]; max: number }>("/api/my-stocks", { signal });
export const addMine = (ticker: string, sector: string) => send<{ added: boolean; mine: Mine }>("/api/my-stocks", json("POST", { ticker, sector }));
export const removeMine = (ticker: string) => send<{ removed: boolean }>(`/api/my-stocks?ticker=${encodeURIComponent(ticker)}`, { method: "DELETE" });

export type Found = { status: "found"; list: { name: string } } | { status: "choose"; options: ListSummary[] } | { status: "none"; suggestions: ListSummary[]; sectors: string[] } | { status: "unavailable" };
export const findSector = (q: string) => send<Found>(`/api/sector?q=${encodeURIComponent(q)}`).then((r) => (r.ok ? ({ ok: true as const, found: r as unknown as Found }) : r));
/** Asks the server to build the sector and keep it for everyone (or hand back the one it already has). */
export const buildSector = (name: string) => send<{ sector: Sector; created: boolean }>("/api/sectors", json("POST", { name }));
