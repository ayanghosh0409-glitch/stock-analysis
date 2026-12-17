/** "Added by you": a diamond and words, so it never relies on colour. The diamond is decoration; the words say it. */
export default function AddedTag({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-line bg-surface2 px-2 py-0.5 text-[11px] font-medium text-ink ${className}`}>
      <svg aria-hidden="true" width="9" height="9" viewBox="0 0 10 10" className="shrink-0">
        <path d="M5 0.5 9.5 5 5 9.5 0.5 5z" fill="currentColor" />
      </svg>
      Added by you
    </span>
  );
}
