import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SipLedger — Official State Liquor Price Reference & Tasting Ledger",
  description:
    "Members-only multi-state official liquor price catalog, Curator & Member tasting notes, and two-tier cocktail & mocktail recipe book.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-950 text-stone-100 antialiased">
        {children}
      </body>
    </html>
  );
}
