import { HallOfFame } from "@/components/showroom/HallOfFame";
import { Screen } from "@/components/ui/Screen";
import { FIXTURE_ENTRIES } from "@/lib/fixtures";
import { topTen } from "@/lib/showroom/ranking";

/** Dev preview of the hall of fame with invented data (public only under `next dev`). */
export default function ShowroomPreview() {
  return (
    <Screen title="Showroom" backHref="/styleguide" variant="party">
      <HallOfFame entries={topTen(FIXTURE_ENTRIES)} number={3} date="21.12.2026" />
    </Screen>
  );
}
