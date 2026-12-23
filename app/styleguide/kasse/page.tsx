import { KasseView } from "@/components/kasse/KasseView";
import { Screen } from "@/components/ui/Screen";

const M = ["aaaaaaaa-1", "bbbbbbbb-2", "cccccccc-3"];

/** Dev preview of the purse with invented data (public only under `next dev`). */
export default function KassePreview() {
  return (
    <Screen title="Kasse" backHref="/styleguide" variant="bag">
      <KasseView
        initial={{
          connected: true,
          myTricountUuid: M[0],
          queued: [
            {
              id: "q1",
              title: "Booster Bundle",
              amount_eur: "29.99",
              paid_by_member_uuid: M[1],
              split: { mode: "equal", members: M },
              tricount_entry_id: null,
              sync_status: "failed",
              created_at: "2026-12-20T18:00:00Z",
            },
          ],
          overview: {
            title: "Team Rakete Kasse",
            currency: "EUR",
            members: [
              { uuid: M[0], name: "Ash" },
              { uuid: M[1], name: "Misty" },
              { uuid: M[2], name: "Rocko" },
            ],
            balances: [
              { uuid: M[0], cents: 4250 },
              { uuid: M[1], cents: -1200 },
              { uuid: M[2], cents: -3050 },
            ],
            recent: [
              {
                id: 1,
                date: "2026-12-20 18:00:00.000000",
                description: "Display Paldeas Schicksale",
                amountCents: 15999,
                payerUuid: M[0],
              },
              {
                id: 2,
                date: "2026-12-18 12:00:00.000000",
                description: "Sleeves",
                amountCents: 899,
                payerUuid: M[2],
              },
            ],
          },
        }}
      />
    </Screen>
  );
}
