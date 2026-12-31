import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: `${site.name}, ${site.role.toLowerCase()}`,
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { type: "profile", locale: "nl_NL", url: "/", siteName: site.name },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#1a34e0", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="nl" className={mona.variable}>
      <body>{children}</body>
    </html>
  );
}
