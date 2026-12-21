import type { Metadata, Viewport } from "next";
import { Jersey_15, Pixelify_Sans } from "next/font/google";
import { SettingsApplier } from "@/components/ui/SettingsApplier";
import { StatusBar } from "@/components/ui/StatusBar";
import styles from "./layout.module.css";
import "./globals.css";

// OFL-licensed pixel fonts, self-hosted by next/font at build time (no request to Google at runtime).
// Jersey 15: labels, titles, numbers. Pixelify Sans: running text.
const jersey = Jersey_15({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-jersey",
  display: "swap",
});

const pixelify = Pixelify_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-pixelify",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PokéScan",
  description: "Private Pokémon-Kartensammlung",
  // Private app: keep it out of search engines (Spec 4.7).
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#141418",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${jersey.variable} ${pixelify.variable}`}>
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
