"use client";

import { useEffect } from "react";

export const UNDO_SECONDS = 10;

/**
 * "Stock L removed from your dashboard. Undo": a bar at the bottom of the page that stays for ten seconds. It is announced to
 * screen readers when it appears. `note` is an error from the last try (the removal or the undo), shown in its place.
 */
export default function UndoBar({ message, onUndo, onClose, error = false }: { message: string; onUndo?: () => void; onClose: () => void; error?: boolean }) {
  useEffect(() => {
    const t = setTimeout(onClose, (error ? 8 : UNDO_SECONDS) * 1000);
    return () => clearTimeout(t);
  }, [message, error, onClose]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3">
      <div
        role={error ? "alert" : "status"}
        className="pointer-events-auto flex max-w-xl flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-surface px-4 py-2 text-sm shadow-xl"
      >
        <span>{message}</span>
        {onUndo && (
          <button type="button" onClick={onUndo} className="inline-flex min-h-11 items-center px-1 font-semibold text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-accent lg:min-h-9">
            Undo
          </button>
        )}
        <button type="button" aria-label="Dismiss" onClick={onClose} className="ml-auto inline-flex size-11 items-center justify-center rounded-lg text-lg text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent lg:size-9">
          <span aria-hidden="true">×</span>
        </button>
      </div>
    </div>
  );
}
