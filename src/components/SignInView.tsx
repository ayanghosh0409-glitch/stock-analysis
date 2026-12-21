"use client";

import { useSearchParams } from "next/navigation";
import { safeReturnTo } from "@/lib/returnTo";
import { useAuth } from "./AuthProvider";
import { LogoMark } from "./Sidebar";

const primary =
  "inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-primary bg-primary px-5 text-[15px] font-bold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const outline =
  "inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-ink bg-surface px-5 text-[15px] font-bold text-ink hover:bg-surface2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const quiet = "inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent";

/** The shapes on the ink panel, from the design board. Fixed colours: the panel is ink in both themes. */
function Shapes() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 360" width="100%" className="hidden max-w-[360px] lg:block">
      <circle cx="90" cy="90" r="60" fill="#2456e6" />
      <path d="M180 180h120a120 120 0 0 1-120 120z" fill="#c5bcae" />
      <rect x="200" y="30" width="28" height="110" fill="#2456e6" />
      <rect x="244" y="30" width="28" height="110" fill="#2456e6" />
      <rect x="288" y="30" width="28" height="110" fill="#2456e6" />
      <path d="M30 180h120v120a120 120 0 0 1-120-120z" fill="#6f6151" />
      <circle cx="90" cy="240" r="34" fill="#f5f2eb" />
    </svg>
  );
}

/**
 * The sign-in page: what the site is, and "Continue with Google". It also explains the three ways a sign-in can end without one
 * (cancelled at Google, failed, or not set up), and always offers a way back to browsing as a guest.
 */
export default function SignInView() {
  const q = useSearchParams();
  const auth = useAuth();
  const returnTo = safeReturnTo(q.get("returnTo"));
  const error = q.get("error");
  const login = `/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
  const unconfigured = error === "unconfigured" || (auth.status === "ready" && !auth.configured);

  const problem =
    error === "cancelled"
      ? { eyebrow: "You closed Google", title: "Sign-in was cancelled", text: "Nothing changed. You are still browsing as a guest." }
      : error === "failed"
        ? { eyebrow: "Google or our side failed", title: "We could not sign you in", text: "Something went wrong on the way back from Google. No account was changed. Try again in a moment." }
        : null;

  return (
    <main className="flex min-h-screen flex-wrap">
      <section aria-label="About this site" className="flex flex-[1_1_520px] flex-col justify-center gap-5 bg-[#1f1915] px-6 py-10 text-[#f5f2eb] sm:px-12 lg:gap-7 lg:px-16 lg:py-14">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-lg font-bold">Stock Analysis</span>
        </div>
        <p className="max-w-[460px] font-display text-[32px] font-bold leading-[1.1] tracking-tight lg:mt-6 lg:text-[46px]">Find the stocks that beat their sector.</p>
        <p className="max-w-[440px] text-base text-[#c5bcae] lg:text-[17px]">A simple screen for Indian listed stocks. ROE against the sector, four years of profit, one clear verdict.</p>
        <Shapes />
      </section>

      <section aria-label="Sign in" className="flex flex-[1_1_480px] items-center justify-center bg-bg px-6 py-12 sm:px-12 lg:py-14">
        <div className="w-full max-w-[400px]">
          {auth.status === "ready" && auth.user ? (
            <>
              <h1 className="text-[32px]">You are signed in</h1>
              <p className="mt-2 text-sm text-muted">
                Signed in as <span className="font-medium text-ink">{auth.user.name || auth.user.email}</span>. Building a sector and watching a stock are available.
              </p>
              <a href={returnTo} className={`${primary} mt-6`}>
                Continue to the site
              </a>
            </>
          ) : unconfigured ? (
            <>
              <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted">Not set up yet</p>
              <h1 className="mt-1 text-[32px]">Sign-in is not available</h1>
              <p className="mt-2 text-sm text-muted">This site has no Google sign-in set up yet, so building a sector and watching a stock are switched off. Everything else works as a guest.</p>
              <a href={returnTo} className={`${primary} mt-6`}>
                Keep browsing
              </a>
            </>
          ) : problem ? (
            <div role="alert">
              <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted">{problem.eyebrow}</p>
              <h1 className="mt-1 text-[32px]">{problem.title}</h1>
              <p className="mt-2 text-sm text-muted">{problem.text}</p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <a href={login} className={`${primary} sm:w-auto`}>
                  Try again
                </a>
                <a href={returnTo} className={quiet}>
                  Keep browsing
                </a>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-[32px]">Sign in</h1>
              <p className="mb-7 mt-2 text-[15px] text-muted">Sign in to build sectors, add stocks and watch them. Browsing needs no account.</p>
              <a href={login} className={outline}>
                <span aria-hidden="true" className="flex size-[22px] items-center justify-center rounded-full border-2 border-ink text-xs font-bold">
                  G
                </span>
                Continue with Google
              </a>
              <p className="mt-4 rounded-xl border border-line bg-surface2 px-4 py-3 text-[13px]">
                <b>What we keep:</b> your email, name and Google ID. No password is stored, and nothing is posted to your Google account.
              </p>
              <div className="my-6 flex items-center gap-3 text-xs text-muted" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>
              <a href={returnTo} className={outline}>
                Continue as a guest →
              </a>
              <p className="mt-2.5 text-center text-xs text-muted">Guests can view everything but cannot build, add or watch.</p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
