import { ScannerApp } from "@/components/scanner/ScannerApp";
import { Screen } from "@/components/ui/Screen";

/** Dev preview of the scanner UI (public only under `next dev`). */
export default function ScannerPreviewPage() {
  return (
    <Screen title="Scanner" backHref="/styleguide">
      <ScannerApp />
    </Screen>
  );
}
