import type { Metadata } from "next";
// DM Sans (text) and Space Grotesk (headlines, big numbers), self-hosted from the npm packages so the build and the page make no calls to a font CDN.
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "Stock Analysis – sector screener",
  description: "Sector-wise primary stock screen: ROE and ROCE against the industry median, with a separate 5-year profit consistency flag.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
