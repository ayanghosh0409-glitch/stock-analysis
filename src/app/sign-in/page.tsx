import type { Metadata } from "next";
import { Suspense } from "react";
import data from "../../../data/stocks.json";
import SignInView from "@/components/SignInView";
import { topSectorsByStrong } from "@/lib/signInHighlights";
import type { Dataset } from "@/lib/types";

export const metadata: Metadata = { title: "Sign in – Stock Analysis", description: "Sign in with Google to build sectors and watch stocks. Browsing needs no account." };

// The page is the same for everyone and built once; what it says depends on the address (?error=…&returnTo=…), read in the browser.
// The three sector chips on the ink panel are worked out from the listed sectors at build time.
export default function SignInPage() {
  const highlights = topSectorsByStrong((data as Dataset).sectors, 3);
  return (
    <Suspense fallback={null}>
      <SignInView highlights={highlights} />
    </Suspense>
  );
}
