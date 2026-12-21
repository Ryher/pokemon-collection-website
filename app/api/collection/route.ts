import { NextResponse } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { AddItemSchema } from "@/lib/collection/schema";
import { addToCollection } from "@/lib/collection/service";
import { recordHallOfFame } from "@/lib/showroom/hallOfFame";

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
    if (result.status === "created" || result.status === "incremented") {
      await recordHallOfFame(ctx.supabase);
    }
    switch (result.status) {
      case "created":
        return NextResponse.json(result, { status: 201 });
      case "incremented":
        return NextResponse.json(result);
      case "duplicate":
        return NextResponse.json(result, { status: 409 });
      case "unknown-card":
        return jsonError(404, "Karte nicht gefunden");
    }
  } catch (error) {
    return serverError(error);
  }
}
