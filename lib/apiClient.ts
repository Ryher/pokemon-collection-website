/** Result of a call to our own API. `status` 0 = no connection. */
export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T;
  /** Ready-to-show German message, set whenever ok is false */
  error: string;
}

/**
 * fetch for our own API routes that never throws: a dead spot must show a message instead of
 * leaving a button on "Speichert …" forever.
 */
export async function api<T = Record<string, unknown>>(
  url: string,
  { method = "GET", body, signal }: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      signal,
      ...(body === undefined
        ? {}
        : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    return {
      ok: false,
      status: 0,
      data: {} as T,
      error: "Keine Verbindung. Prüf dein Internet und versuch es noch einmal.",
    };
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  const fallback =
    res.status === 401
      ? "Du bist nicht mehr angemeldet. Lade die Seite neu und melde dich an."
      : (data.error ?? "Das hat nicht geklappt. Versuch es noch einmal.");
  return { ok: res.ok, status: res.status, data, error: res.ok ? "" : fallback };
}
