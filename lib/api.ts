import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";

export function jsonError(status: number, error: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status });
}

/** Parses and validates a JSON body; returns the data or a 400 response. */
export async function readJson<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.infer<S> | NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Ungültiges JSON");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Ungültige Eingabe", { issues: parsed.error.issues });
  }
  return parsed.data;
}

/** Postgres unique violation (e.g. same card/variant/condition twice). */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export function serverError(error: unknown) {
  console.error(error);
  return jsonError(500, "Da ist etwas schiefgelaufen");
}
