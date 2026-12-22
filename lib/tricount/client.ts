import { generateKeyPairSync, randomUUID } from "node:crypto";

/**
 * Minimal client for the UNOFFICIAL Tricount API (Spec 4.4), following the reverse-engineered
 * docs of the MIT project elrandar/tricount-api. Server-side only: the share token gives
 * write access to the real tricount. May break when Tricount updates its app.
 */

const BASE_URL = "https://api.tricount.bunq.com";
const TIMEOUT_MS = 12_000;
export const DEFAULT_TRICOUNT_USER_AGENT =
  "com.bunq.tricount.android:RELEASE:14.10.1:500004160:ANDROID:13:C";

/** Persisted identity of "our app installation" (store server-side, e.g. tricount_connection). */
export interface TricountInstallation {
  appId: string;
  publicKey: string;
  privateKey: string;
}

export interface TricountSession {
  token: string;
  userId: number;
}

export interface TricountAmount {
  value: string;
  currency: string;
}

export interface TricountMembership {
  id: number;
  uuid: string;
  status?: string;
  alias?: { display_name?: string };
}

export interface TricountAllocation {
  membership?: { RegistryMembershipNonUser?: TricountMembership } & Record<string, unknown>;
  membership_uuid?: string;
  amount: TricountAmount;
  type?: "AMOUNT" | "RATIO";
  share_ratio?: number;
}

export interface TricountEntry {
  id: number;
  uuid: string;
  date: string;
  description?: string;
  type_transaction?: "NORMAL" | "INCOME" | "BALANCE";
  status?: string;
  amount: TricountAmount;
  membership_owned?: { RegistryMembershipNonUser?: TricountMembership } & Record<string, unknown>;
  allocations?: TricountAllocation[];
}

export interface TricountRegistry {
  id: number;
  uuid: string;
  title: string;
  currency: string;
  status?: string;
  public_identifier_token?: string;
  memberships: ({ RegistryMembershipNonUser?: TricountMembership } & Record<string, unknown>)[];
  all_registry_entry?: ({ RegistryEntry?: TricountEntry } & Record<string, unknown>)[];
}

export class TricountError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TricountError";
  }
}

/** "https://tricount.com/tAbC123" -> "tAbC123" */
export function shareTokenFromLink(link: string): string {
  const segment = link.trim().replace(/\/+$/, "").split("/").pop() ?? "";
  if (!/^t[A-Za-z0-9]+$/.test(segment)) {
    throw new Error("Tricount share link not recognized (expected …/tXXXXXXXX)");
  }
  return segment;
}

export function createInstallation(): TricountInstallation {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "pkcs1", format: "pem" },
    privateKeyEncoding: { type: "pkcs1", format: "pem" },
  });
  return { appId: randomUUID(), publicKey, privateKey };
}

type ResponseItem = Record<string, unknown>;

function findInResponse<T>(items: ResponseItem[], key: string): T | undefined {
  for (const item of items) if (key in item) return item[key] as T;
  return undefined;
}

export class TricountClient {
  constructor(
    private readonly installation: TricountInstallation,
    private readonly userAgent = DEFAULT_TRICOUNT_USER_AGENT,
    private session?: TricountSession,
  ) {}

  private async request<T>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    body?: unknown,
  ): Promise<T> {
    const headers: Record<string, string> = {
      "User-Agent": this.userAgent,
      "app-id": this.installation.appId,
      "X-Bunq-Client-Request-Id": randomUUID(),
      accept: "application/json",
    };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (this.session) headers["X-Bunq-Client-Authentication"] = this.session.token;

    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 200);
      try {
        const parsed = JSON.parse(text) as { Error?: { error_description?: string }[] };
        detail = parsed.Error?.[0]?.error_description ?? detail;
      } catch {
        /* keep raw text */
      }
      const hint = /update your app/i.test(detail)
        ? " – raise the version in TRICOUNT_USER_AGENT"
        : "";
      throw new TricountError(`Tricount ${res.status}: ${detail}${hint}`, res.status);
    }
    return (text ? JSON.parse(text) : {}) as T;
  }

  /** Registers this installation and opens a session (call again on 401). */
  async connect(): Promise<TricountSession> {
    this.session = undefined;
    const res = await this.request<{ Response: ResponseItem[] }>(
      "POST",
      "/v1/session-registry-installation",
      {
        app_installation_uuid: this.installation.appId,
        client_public_key: this.installation.publicKey,
        device_description: "Android",
      },
    );
    const token = findInResponse<{ token: string }>(res.Response, "Token")?.token;
    const user = findInResponse<{ id: number }>(res.Response, "UserPerson");
    if (!token || !user) throw new TricountError("Tricount: unexpected session response", 500);
    this.session = { token, userId: user.id };
    return this.session;
  }

  private get userId(): number {
    if (!this.session) throw new Error("TricountClient: call connect() first");
    return this.session.userId;
  }

  /**
   * Links this installation to the tricount (needed before writing; reading works without).
   * Adds no member: the installation is linked to an existing membership. Idempotent.
   * Never "leave" via all_registry_deleted – its effect on the shared tricount is unverified.
   */
  async joinByShareToken(shareToken: string): Promise<void> {
    await this.request("POST", `/v1/user/${this.userId}/registry-synchronization`, {
      all_registry_active: [{ public_identifier_token: shareToken }],
      all_registry_archived: [],
      all_registry_deleted: [],
    });
  }

  /** Read-only: loads a tricount by its share token. */
  async getRegistryByShareToken(shareToken: string): Promise<TricountRegistry> {
    const res = await this.request<{ Response: ResponseItem[] }>(
      "GET",
      `/v1/user/${this.userId}/registry?public_identifier_token=${encodeURIComponent(shareToken)}`,
    );
    const registry = findInResponse<TricountRegistry>(res.Response, "Registry");
    if (!registry) throw new TricountError("Tricount: registry not found", 404);
    return registry;
  }

  /** WRITE: creates an expense in the real tricount. */
  async createExpense(
    registryId: number,
    input: {
      description: string;
      amountEur: number;
      payerUuid: string;
      allocations: { membershipUuid: string; amountEur: number }[];
      date?: Date;
      /** Stable id of the entry, so a resend can be recognized (see findSentEntry) */
      uuid?: string;
    },
  ): Promise<number> {
    const eur = (v: number) => ({ value: (-Math.abs(v)).toFixed(2), currency: "EUR" });
    const res = await this.request<{ Response: ResponseItem[] }>(
      "POST",
      `/v1/user/${this.userId}/registry/${registryId}/registry-entry`,
      {
        uuid: input.uuid ?? randomUUID(),
        description: input.description,
        amount: eur(input.amountEur),
        membership_uuid_owner: input.payerUuid,
        allocations: input.allocations.map((a) => ({
          membership_uuid: a.membershipUuid,
          amount: eur(a.amountEur),
          type: "AMOUNT",
        })),
        type_transaction: "NORMAL",
        status: "ACTIVE",
        date: formatTricountDate(input.date ?? new Date()),
      },
    );
    const id = findInResponse<{ id: number }>(res.Response, "Id")?.id;
    if (!id) throw new TricountError("Tricount: no id in create response", 500);
    return id;
  }

  /** WRITE: deletes an entry. Only ever call this for entries the app created itself. */
  async deleteEntry(registryId: number, entryId: number): Promise<void> {
    await this.request(
      "DELETE",
      `/v1/user/${this.userId}/registry/${registryId}/registry-entry/${entryId}`,
    );
  }
}

/** "YYYY-MM-DD HH:MM:SS.ffffff" (UTC) */
export function formatTricountDate(d: Date): string {
  const iso = d.toISOString(); // 2026-12-15T22:30:00.123Z
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)}.${iso.slice(20, 23)}000`;
}

/**
 * Finds an expense that already reached Tricount. Needed before every resend: a request can
 * succeed there although we never saw the answer (timeout, crash), and sending it again would
 * book the money twice. Matches our uuid, or – in case Tricount assigns its own – the exact
 * creation time (milliseconds) together with title and amount.
 */
export function findSentEntry(
  entries: TricountEntry[],
  sent: { uuid: string; date: Date; description: string; amountCents: number },
): TricountEntry | undefined {
  const date = formatTricountDate(sent.date);
  return entries.find(
    (e) =>
      e.uuid === sent.uuid ||
      (e.date === date &&
        e.description === sent.description &&
        Math.round(Math.abs(Number(e.amount.value)) * 100) === sent.amountCents),
  );
}

/** Flattens the "RegistryMembershipNonUser" wrappers. */
export function membersOf(registry: TricountRegistry): TricountMembership[] {
  return registry.memberships.flatMap((m) =>
    m.RegistryMembershipNonUser ? [m.RegistryMembershipNonUser] : [],
  );
}

export function entriesOf(registry: TricountRegistry): TricountEntry[] {
  return (registry.all_registry_entry ?? []).flatMap((e) =>
    e.RegistryEntry ? [e.RegistryEntry] : [],
  );
}
