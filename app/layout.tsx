import type { Metadata, Viewport } from "next";
import { Handjet } from "next/font/google";
import localFont from "next/font/local";
import { SettingsApplier } from "@/components/ui/SettingsApplier";
import { StatusBar } from "@/components/ui/StatusBar";
import styles from "./layout.module.css";
import "./globals.css";

// OFL-licensed pixel font, self-hosted by next/font at build time (no request to Google at runtime).
const handjet = Handjet({
  subsets: ["latin", "latin-ext"],
  variable: "--font-handjet",
  display: "swap",
});

// Handjet only has a slashed zero, which reads like an 8 in prices: take an open one from our own
// one-glyph font (derived from Handjet, see app/fonts/OFL.txt).
const zero = localFont({
  src: "./fonts/zero.woff2",
  variable: "--font-zero",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+30" }],
});

export const metadata: Metadata = {
  title: "PokéScan",
  description: "Private Pokémon-Kartensammlung",
  // Private app: keep it out of search engines (Spec 4.7).
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#181818",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${handjet.variable} ${zero.variable}`}>
      <body>
        <SettingsApplier />
        <div className={styles.frame}>
          <StatusBar />
          <div className={styles.viewport}>{children}</div>
        </div>
      </body>
    </html>
  );
}
