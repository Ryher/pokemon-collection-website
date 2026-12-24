import { NextResponse } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { ProfileSchema } from "@/lib/trainer/profile";
import { saveProfile } from "@/lib/trainer/profileServer";

/** Postgres foreign key violation: the chosen card is no longer in the collection. */
const FK_VIOLATION = "23503";

/** PUT /api/profile – the own trainer profile (Spec 2.6). */
export async function PUT(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, ProfileSchema);
  if (body instanceof NextResponse) return body;
  try {
    await saveProfile(ctx.supabase, ctx.userId, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: string }).code === FK_VIOLATION)
      return jsonError(409, "Eine deiner Lieblingskarten ist nicht mehr in der Sammlung");
    return serverError(error);
  }
}
