import { NextResponse } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { AddItemSchema } from "@/lib/collection/schema";
import { addToCollection } from "@/lib/collection/service";
import { recordHallOfFame } from "@/lib/showroom/hallOfFame";
import { checkBadges } from "@/lib/trainer/server";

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
    let badges: { key: string; title: string }[] = [];
    if (result.status === "created" || result.status === "incremented") {
      await recordHallOfFame(ctx.supabase);
      badges = (await checkBadges(ctx.supabase, ctx.userId)).map(({ key, title }) => ({
        key,
        title,
      }));
    }
    switch (result.status) {
      case "created":
        return NextResponse.json({ ...result, badges }, { status: 201 });
      case "incremented":
        return NextResponse.json({ ...result, badges });
      case "duplicate":
        return NextResponse.json(result, { status: 409 });
      case "unknown-card":
        return jsonError(404, "Karte nicht gefunden");
    }
  } catch (error) {
    return serverError(error);
  }
}
