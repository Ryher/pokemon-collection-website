import { Screen } from "@/components/ui/Screen";
import { OcrTester } from "./OcrTester";

/** Dev tool (public only under `next dev`, see lib/auth/paths.ts). */
export default function OcrTestPage() {
  return (
    <Screen title="OCR-Test" backHref="/styleguide">
      <div style={{ padding: 16 }}>
        <OcrTester />
      </div>
    </Screen>
  );
}
