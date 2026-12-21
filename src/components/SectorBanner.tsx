import { sectorBlurb, type SectorIconKey } from "@/lib/sectorBanner";

/** The small flat pictures beside a sector's name, drawn in the palette (blue, ink, secondary, accent). IT, Pharma, FMCG, Auto, Banking and Airlines are from the design board. */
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
          <circle cx="17" cy="17" r="12" fill="#1f1915" />
          <circle cx="17" cy="17" r="7" fill="#c5bcae" />
          <circle cx="17" cy="17" r="2.5" fill="#2456e6" />
          <path d="M17 10v4M17 20v4M10 17h4M20 17h4" stroke="#1f1915" strokeWidth="1.6" />
        </>
      );
    case "parts":
      return (
        <>
          <path d="M17 4l11 6.5v13L17 30 6 23.5v-13z" fill="#6f6151" />
          <path d="M17 9l6.6 3.8v7.4L17 24l-6.6-3.8v-7.4z" fill="#c5bcae" />
          <circle cx="17" cy="16.5" r="3" fill="#2456e6" />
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
    case "bank":
      return (
        <>
          <rect x="5" y="26" width="24" height="3" fill="#1f1915" />
          <rect x="8" y="14" width="3.5" height="11" fill="#6f6151" />
          <rect x="15.2" y="14" width="3.5" height="11" fill="#6f6151" />
          <rect x="22.5" y="14" width="3.5" height="11" fill="#6f6151" />
          <path d="M4 13L17 5l13 8z" fill="#2456e6" />
        </>
      );
    case "airline":
      return (
        <>
          <path d="M4 17L30 5 22 29l-5-9z" fill="#c5bcae" />
          <path d="M30 5L17 20l-13-3z" fill="#2456e6" />
          <path d="M17 20l5 9" stroke="#6f6151" strokeWidth="2" />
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

/** A sector's picture in its small tile: the banner shows it, and the sign-in page's sector chips do too. */
export function SectorPicture({ name, built = false, size = 34, className = "" }: { name: string; built?: boolean; size?: number; className?: string }) {
  const { icon } = sectorBlurb(name, built);
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 34 34" className={`box-content shrink-0 ${className}`} style={{ width: size, height: size }}>
      <Picture icon={icon} />
    </svg>
  );
}

/**
 * The header band of a sector page (design board, US-22): a tinted band with a blue edge, the sector's picture, the breadcrumb, the
 * name and a one-line description. Whatever acts on the sector (pin it, look up a company) sits at the right.
 */
export default function SectorBanner({ name, crumb, built, children }: { name: string; crumb: string; built: boolean; children?: React.ReactNode }) {
  const { line } = sectorBlurb(name, built);
  return (
    <header className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-line border-l-[6px] border-l-accent bg-banner px-4 py-4 sm:px-5">
      <SectorPicture name={name} built={built} className="rounded-[10px] bg-surface p-[5px]" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{crumb}</p>
        <h1 className="mt-0.5 text-[28px] sm:text-[34px]">{name}</h1>
        <p className="mt-0.5 text-[13px] text-muted">{line}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>}
    </header>
  );
}
