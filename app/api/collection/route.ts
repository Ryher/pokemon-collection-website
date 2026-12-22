import { NextResponse } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { afterCollectionChange } from "@/lib/collection/afterChange";
import { AddItemSchema } from "@/lib/collection/schema";
import { addToCollection } from "@/lib/collection/service";

/**
 * POST /api/collection – add a copy (Spec 2.2, step 6).
 * 201 created / 200 incremented / 409 duplicate (ask the user) / 404 unknown card.
 */
export async function POST(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const input = await readJson(request, AddItemSchema);
  if (input instanceof NextResponse) return input;

  try {
    const result = await addToCollection(ctx.supabase, input);
    switch (result.status) {
      case "created":
      case "incremented": {
        const { badges } = await afterCollectionChange(ctx.supabase, ctx.userId);
        const status = result.status === "created" ? 201 : 200;
        return NextResponse.json({ ...result, badges }, { status });
      }
      case "duplicate":
        return NextResponse.json(result, { status: 409 });
      case "unknown-card":
        return jsonError(404, "Karte nicht gefunden");
    }
  } catch (error) {
    return serverError(error);
  }
}
