import { NextResponse } from "next/server";
import { isUniqueViolation, jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { UpdateItemSchema } from "@/lib/collection/schema";
import { deleteCollectionItem, updateCollectionItem } from "@/lib/collection/service";

const UUID_RE = /^[0-9a-f-]{36}$/i;

/** PATCH /api/collection/:id – edit quantity, condition, variant, price, notes. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/collection/[id]">) {
  const member = await requireMemberApi();
  if (member instanceof NextResponse) return member;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return jsonError(400, "Ungültige ID");
  const input = await readJson(request, UpdateItemSchema);
  if (input instanceof NextResponse) return input;

  try {
    const item = await updateCollectionItem(member.supabase, id, input);
    if (!item) return jsonError(404, "Eintrag nicht gefunden");
    return NextResponse.json({ item });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return jsonError(409, "Diese Karte gibt es in dieser Variante und diesem Zustand schon.");
    }
    return serverError(error);
  }
}

/** DELETE /api/collection/:id */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/collection/[id]">) {
  const member = await requireMemberApi();
  if (member instanceof NextResponse) return member;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return jsonError(400, "Ungültige ID");

  try {
    const deleted = await deleteCollectionItem(member.supabase, id);
    return deleted
      ? new NextResponse(null, { status: 204 })
      : jsonError(404, "Eintrag nicht gefunden");
  } catch (error) {
    return serverError(error);
  }
}
