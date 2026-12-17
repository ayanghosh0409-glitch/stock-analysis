"use client";

/**
 * The Overview's "Look up a company not on the list" card (wireframe boards 16 and 18). It sits under the build-a-sector box and is the
 * visible way into the lookup: the button takes the person to the search box, where typing a name that matches nothing offers the
 * Yahoo Finance lookup. Looking up is open to everyone; adding the company to your own dashboard needs an account.
 */
export default function LookupEntry() {
  return (
    <section aria-label="Look up a company" className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="min-w-0 flex-1 basis-64">
        <h2 className="text-base font-semibold tracking-tight">Look up a company not on the list</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          See how any NSE or BSE company screens, from Yahoo Finance. Open to everyone, signed in or not. Signed in, you can add it to your own dashboard.
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0 });
          const box = document.getElementById("site-search");
          box?.focus();
        }}
        className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 text-sm font-semibold hover:bg-surface2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:min-h-9"
      >
        Look up
      </button>
    </section>
  );
}
