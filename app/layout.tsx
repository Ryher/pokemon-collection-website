import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PokéScan",
  description: "Private Pokémon-Kartensammlung",
  // Private app: keep it out of search engines (Spec 4.7).
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
