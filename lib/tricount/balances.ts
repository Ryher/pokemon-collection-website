/**
 * Balances and splits for the shared tricount (Spec 2.5). Tricount has no balance endpoint, so
 * balances are computed from the entries. All math in cents. Pure functions, unit tested.
 */
import type { TricountAllocation, TricountEntry, TricountMembership } from "./client";

type MemberRef = { RegistryMembershipNonUser?: TricountMembership } & Record<string, unknown>;

/** UUID of a membership reference (entries wrap it in "RegistryMembershipNonUser"). */
export function memberUuid(ref: MemberRef | undefined, fallback?: string): string | undefined {
  if (!ref) return fallback;
  const inner =
    ref.RegistryMembershipNonUser ?? (Object.values(ref)[0] as TricountMembership | undefined);
  return inner?.uuid ?? fallback;
}

export const toCents = (value: string | number) => Math.round(Number(value) * 100);

/**
 * Positive balance = the group owes this member money; negative = the member owes the group.
 * Expenses have negative amounts: the owner paid |amount|, each allocation consumed |share|.
 * The same formula covers income and reimbursements (signs flip). Deleted entries are ignored.
 */
export function computeBalances(entries: TricountEntry[]): Map<string, number> {
  const cents = new Map<string, number>();
  const add = (uuid: string | undefined, delta: number) => {
    if (!uuid) return;
    cents.set(uuid, (cents.get(uuid) ?? 0) + delta);
  };
  for (const e of entries) {
    if (e.status && e.status !== "ACTIVE") continue;
    add(memberUuid(e.membership_owned), -toCents(e.amount.value));
    for (const a of e.allocations ?? []) {
      add(memberUuid(a.membership, a.membership_uuid), toCents(a.amount.value));
    }
  }
  return cents;
}

/**
 * Splits an amount evenly in cents; the leftover cents go to the first members so the shares
 * always add up exactly (Tricount stores exact allocations).
 */
export function splitEvenly(totalCents: number, memberUuids: string[]): Map<string, number> {
  if (memberUuids.length === 0) throw new Error("Mindestens eine Person muss beteiligt sein");
  const base = Math.floor(totalCents / memberUuids.length);
  let rest = totalCents - base * memberUuids.length;
  return new Map(
    memberUuids.map((uuid) => {
      const extra = rest > 0 ? 1 : 0;
      rest -= extra;
      return [uuid, base + extra];
    }),
  );
}

/** Custom split must add up to the total (± 0 cents). */
export function validateCustomSplit(
  totalCents: number,
  shares: Map<string, number>,
): string | null {
  const sum = [...shares.values()].reduce((a, b) => a + b, 0);
  if ([...shares.values()].some((v) => v < 0)) return "Anteile dürfen nicht negativ sein";
  if (sum !== totalCents) {
    return `Die Anteile ergeben ${(sum / 100).toFixed(2).replace(".", ",")} € statt ${(totalCents / 100).toFixed(2).replace(".", ",")} €`;
  }
  return null;
}

export type { TricountAllocation };
