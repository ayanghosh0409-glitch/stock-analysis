import { sectorBlurb, type SectorIconKey } from "@/lib/sectorBanner";

/** The small flat pictures beside a sector's name, drawn in the palette (blue, ink, secondary, accent). IT, Pharma and FMCG are from the design board. */
function Picture({ icon }: { icon: SectorIconKey }) {
  switch (icon) {
    case "it":
      return (
        <>
          <rect x="6" y="6" width="9" height="9" fill="#2456e6" />
          <rect x="19" y="6" width="9" height="9" fill="#1f1915" />
          <rect x="6" y="19" width="9" height="9" fill="#c5bcae" />
          <rect x="19" y="19" width="9" height="9" fill="#6f6151" />
        </>
      );
    case "pharma":
      return (
        <>
          <circle cx="17" cy="17" r="11" fill="#2456e6" />
          <path d="M17 6a11 11 0 0 1 0 22z" fill="#1f1915" />
        </>
      );
    case "fmcg":
      return (
        <>
          <path d="M6 28V14l11-8 11 8v14z" fill="#c5bcae" />
          <rect x="13" y="18" width="8" height="10" fill="#6f6151" />
          <circle cx="17" cy="12" r="3" fill="#2456e6" />
        </>
      );
    case "auto":
      return (
        <>
          <path d="M5 22l3-8h18l3 8z" fill="#c5bcae" />
          <rect x="4" y="21" width="26" height="5" rx="1.5" fill="#1f1915" />
          <circle cx="11" cy="27" r="3" fill="#2456e6" />
          <circle cx="23" cy="27" r="3" fill="#2456e6" />
        </>
      );
    case "parts":
      return (
        <>
          <circle cx="17" cy="17" r="10" fill="#c5bcae" />
          <circle cx="17" cy="17" r="4" fill="#2456e6" />
          <rect x="15" y="4" width="4" height="6" fill="#1f1915" />
          <rect x="15" y="24" width="4" height="6" fill="#1f1915" />
          <rect x="4" y="15" width="6" height="4" fill="#1f1915" />
          <rect x="24" y="15" width="6" height="4" fill="#1f1915" />
        </>
      );
    case "battery":
      return (
        <>
          <rect x="6" y="10" width="20" height="16" rx="2.5" fill="#1f1915" />
          <rect x="11" y="6" width="4" height="4" fill="#6f6151" />
          <rect x="19" y="6" width="4" height="4" fill="#6f6151" />
          <path d="M18 13l-5 6h4l-1 5 6-7h-4z" fill="#2456e6" />
        </>
      );
    case "built":
      return (
        <>
          <rect x="6" y="19" width="6" height="9" fill="#c5bcae" />
          <rect x="14" y="13" width="6" height="15" fill="#6f6151" />
          <rect x="22" y="6" width="6" height="22" fill="#2456e6" />
        </>
      );
    default:
      return (
        <>
          <circle cx="17" cy="17" r="11" fill="#c5bcae" />
          <circle cx="17" cy="17" r="4" fill="#2456e6" />
        </>
      );
  }
}

/**
 * The header band of a sector page (design board, US-22): a tinted band with a blue edge, the sector's picture, the breadcrumb, the
 * name and a one-line description. Whatever acts on the sector (pin it, look up a company) sits at the right.
 */
export default function SectorBanner({ name, crumb, built, children }: { name: string; crumb: string; built: boolean; children?: React.ReactNode }) {
  const { icon, line } = sectorBlurb(name, built);
  return (
    <header className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-line border-l-[6px] border-l-accent bg-banner px-4 py-4 sm:px-5">
      <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" className="box-content shrink-0 rounded-[10px] bg-surface p-[5px]" style={{ width: 34, height: 34 }}>
        <Picture icon={icon} />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{crumb}</p>
        <h1 className="mt-0.5 text-[28px] sm:text-[34px]">{name}</h1>
        <p className="mt-0.5 text-[13px] text-muted">{line}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>}
    </header>
  );
}
