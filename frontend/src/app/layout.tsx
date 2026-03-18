import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Web3Provider } from "@/components/Web3Provider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

/** Primary sans-serif font — Inter */
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

/** Monospace font — JetBrains Mono */
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MedBadge — Blockchain Vaccination Records",
  description:
    "MedBadge transforms vaccination records into tamper-proof Soulbound Tokens on Base, giving you verifiable ownership of your health data.",
  keywords: ["vaccination", "blockchain", "soulbound", "NFT", "Base", "health", "SBT"],
  openGraph: {
    title: "MedBadge — Your Health, On-Chain",
    description:
      "Tamper-proof vaccination records as Soulbound Tokens. Privacy-first, GDPR compliant.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        {/* PWA meta tags */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0d8be0" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body>
        {/* Skip link — first focusable element for keyboard users */}
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <Web3Provider>
          <Header />
          <main id="main-content" style={{ paddingTop: "60px", minHeight: "100vh" }}>
            {children}
          </main>
          <Footer />
        </Web3Provider>
      </body>
    </html>
  );
}

