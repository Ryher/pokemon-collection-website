import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeBalances, splitEvenly } from "./balances";
import {
  createInstallation,
  entriesOf,
  membersOf,
  shareTokenFromLink,
  TricountClient,
  TricountError,
  type TricountInstallation,
} from "./client";

/**
 * Server-side access to the shared tricount (Spec 2.5 / 4.4). Uses the SERVICE ROLE to read the
 * stored installation (table tricount_connection is service-role only).
 *
 * Lesson from the Phase 0/8 spikes: an installation cannot be registered twice once it joined a
 * tricount, so the session token is stored and reused. When it expires (401), a NEW installation
 * is created and joins again.
 */

interface ConnectionRow {
  id: number;
  app_id: string;
  private_key: string;
  public_key: string;
  token: string | null;
  tricount_user_id: number | null;
  registry_id: number | null;
  share_token: string | null;
  joined: boolean;
}

const userAgent = () => process.env.TRICOUNT_USER_AGENT || undefined;

function envShareToken(): string | null {
  const link = process.env.TRICOUNT_SHARE_LINK;
  return link ? shareTokenFromLink(link) : null;
}

async function freshConnection(admin: SupabaseClient, shareToken: string): Promise<ConnectionRow> {
  const inst = createInstallation();
  const client = new TricountClient(inst, userAgent());
  const session = await client.connect();
  await client.joinByShareToken(shareToken);
  const registry = await client.getRegistryByShareToken(shareToken);
  const row: ConnectionRow = {
    id: 1,
    app_id: inst.appId,
    private_key: inst.privateKey,
    public_key: inst.publicKey,
    token: session.token,
    tricount_user_id: session.userId,
    registry_id: registry.id,
    share_token: shareToken,
    joined: true,
  };
  const { error } = await admin.from("tricount_connection").upsert(row);
  if (error) throw error;
  return row;
}

async function connection(admin: SupabaseClient): Promise<ConnectionRow> {
  const { data, error } = await admin
    .from("tricount_connection")
    .select("*")
    .eq("id", 1)
    .maybeSingle<ConnectionRow>();
  if (error) throw error;
  const shareToken = data?.share_token ?? envShareToken();
  if (!shareToken) throw new TricountError("Kein Tricount verbunden (Teilen-Link fehlt)", 412);
  if (!data || !data.token || !data.joined || data.share_token !== shareToken) {
    return freshConnection(admin, shareToken);
  }
  return data;
}

function clientFor(row: ConnectionRow) {
  const inst: TricountInstallation = {
    appId: row.app_id,
    privateKey: row.private_key,
    publicKey: row.public_key,
  };
  return new TricountClient(inst, userAgent(), {
    token: row.token!,
    userId: row.tricount_user_id!,
  });
}

/** Runs fn with a working client; on an expired session it reconnects once. */
async function withTricount<T>(
  admin: SupabaseClient,
  fn: (client: TricountClient, row: ConnectionRow) => Promise<T>,
): Promise<T> {
  let row = await connection(admin);
  try {
    return await fn(clientFor(row), row);
  } catch (e) {
    if (!(e instanceof TricountError) || e.status !== 401) throw e;
    row = await freshConnection(admin, row.share_token!);
    return fn(clientFor(row), row);
  }
}

export interface TricountOverview {
  title: string;
  currency: string;
  members: { uuid: string; name: string }[];
  balances: { uuid: string; cents: number }[];
  recent: {
    id: number;
    date: string;
    description: string;
    amountCents: number;
    payerUuid: string | null;
  }[];
}

export async function tricountOverview(admin: SupabaseClient): Promise<TricountOverview> {
  return withTricount(admin, async (client, row) => {
    const registry = await client.getRegistryByShareToken(row.share_token!);
    const entries = entriesOf(registry).filter((e) => !e.status || e.status === "ACTIVE");
    const balances = computeBalances(entries);
    const members = membersOf(registry).map((m) => ({
      uuid: m.uuid,
      name: m.alias?.display_name ?? "?",
    }));
    return {
      title: registry.title,
      currency: registry.currency,
      members,
      balances: members.map((m) => ({ uuid: m.uuid, cents: balances.get(m.uuid) ?? 0 })),
      recent: [...entries]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 20)
        .map((e) => ({
          id: e.id,
          date: e.date,
          description: e.description ?? "",
          amountCents: Math.round(Math.abs(Number(e.amount.value)) * 100),
          payerUuid: e.membership_owned?.RegistryMembershipNonUser?.uuid ?? null,
        })),
    };
  });
}

/** Creates the expense in the real tricount; returns the Tricount entry id. */
export async function pushExpense(
  admin: SupabaseClient,
  input: { title: string; amountCents: number; payerUuid: string; shares: Map<string, number> },
): Promise<number> {
  return withTricount(admin, (client, row) =>
    client.createExpense(row.registry_id!, {
      description: input.title,
      amountEur: input.amountCents / 100,
      payerUuid: input.payerUuid,
      allocations: [...input.shares].map(([membershipUuid, cents]) => ({
        membershipUuid,
        amountEur: cents / 100,
      })),
    }),
  );
}

/** Quick check for the status lamp. */
export async function tricountHealthy(admin: SupabaseClient): Promise<boolean> {
  try {
    await withTricount(admin, (client, row) => client.getRegistryByShareToken(row.share_token!));
    return true;
  } catch {
    return false;
  }
}

/** Stored split (expenses.split) -> shares in cents. */
export function sharesFromSplit(
  amountCents: number,
  split: { mode: "equal"; members: string[] } | { mode: "custom"; shares: Record<string, number> },
): Map<string, number> {
  return split.mode === "equal"
    ? splitEvenly(amountCents, split.members)
    : new Map(Object.entries(split.shares));
}

/** Switches to another tricount (Optionen): joins it now with a fresh installation. */
export async function setShareToken(admin: SupabaseClient, shareToken: string): Promise<void> {
  await freshConnection(admin, shareToken);
}
