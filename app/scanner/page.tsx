import type { Metadata } from "next";
import { ScannerApp } from "@/components/scanner/ScannerApp";
import { Screen } from "@/components/ui/Screen";

export const metadata: Metadata = { title: "Scanner · PokéScan" };

export default function ScannerPage() {
  return (
    <Screen title="Scanner" backHref="/">
      <ScannerApp />
    </Screen>
  );
}
