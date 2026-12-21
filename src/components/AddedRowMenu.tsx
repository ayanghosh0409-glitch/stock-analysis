"use client";

import { useEffect, useRef, useState } from "react";

const item = "flex min-h-11 w-full items-center px-4 text-left text-sm hover:bg-surface2 focus-visible:bg-surface2 focus-visible:outline-none lg:min-h-9";

/**
 * The "⋯" on a row of a stock the person added. On a computer it opens a small menu beside the button; on a phone it opens a sheet
 * from the bottom with a Cancel, so the choices are big enough to touch. Escape, a tap elsewhere or Cancel closes it and puts
 * focus back on the button.
 */
export default function AddedRowMenu({ name, onRemove, onOpen }: { name: string; onRemove: () => void; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null); // null: the sheet on a phone
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0); // where the page was scrolled to when the menu opened

  const show = () => {
    const r = button.current!.getBoundingClientRect();
    openedAt.current = window.scrollY;
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const h = 92; // two items and a border
      setPos({ top: r.bottom + 4 + h > window.innerHeight ? r.top - 4 - h : r.bottom + 4, left: Math.max(8, Math.min(r.right - 224, window.innerWidth - 232)) });
    } else setPos(null);
    setOpen(true);
  };
  const close = (restore = true) => {
    setOpen(false);
    if (restore) button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
      const at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
      e.preventDefault();
    };
    const onDown = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node) && close(false);
    // A menu beside a button would be left behind if the page moved; the sheet stays where it is. A scroll event that is only the
    // tail of the scroll that brought the button into view has not moved the page since the menu opened, so it is ignored.
    const onScroll = () => pos && Math.abs(window.scrollY - openedAt.current) > 1 && close(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, pos]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={`More actions for ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : show())}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-base hover:bg-surface2 focus-visible:outline-2 focus-visible:outline-accent lg:size-9"
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open && (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/40 lg:hidden" />
          <div
            ref={menu}
            role="menu"
            aria-label={`Actions for ${name}`}
            style={pos ? { top: pos.top, left: pos.left } : undefined}
            className="fixed z-50 overflow-hidden border border-line bg-surface shadow-xl max-lg:inset-x-0 max-lg:bottom-0 max-lg:rounded-t-2xl max-lg:pb-3 lg:w-56 lg:rounded-xl"
          >
            <p className="border-b border-line px-4 py-3 text-sm lg:hidden">
              <b>{name}</b>
              <span className="block text-xs text-muted">Added by you</span>
            </p>
            <button type="button" role="menuitem" onClick={() => (close(false), onRemove())} className={`${item} font-semibold`}>
              Remove from my dashboard
            </button>
            <button type="button" role="menuitem" onClick={() => (close(false), onOpen())} className={item}>
              Open stock
            </button>
            <button type="button" role="menuitem" onClick={() => close()} className={`${item} border-t border-line lg:hidden`}>
              Cancel
            </button>
          </div>
        </>
      )}
    </>
  );
}
