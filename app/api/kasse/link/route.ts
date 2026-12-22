import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJson, serverError } from "@/lib/api";
import { requireMemberApi } from "@/lib/auth/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { shareTokenFromLink, TricountError } from "@/lib/tricount/client";
import { setShareToken } from "@/lib/tricount/service";

const Body = z.object({ link: z.string().trim().min(5).max(200) });

/**
 * PATCH /api/kasse/link – connect another tricount (Optionen). The link gives WRITE access,
 * so it is stored server-side only and never sent back to the browser.
 */
export async function PATCH(request: Request) {
  const ctx = await requireMemberApi();
  if (ctx instanceof NextResponse) return ctx;
  const body = await readJson(request, Body);
  if (body instanceof NextResponse) return body;
  let token: string;
  try {
    token = shareTokenFromLink(body.link);
  } catch {
    return jsonError(400, "Das ist kein Tricount-Teilen-Link (…/tXXXXXXXX).");
  }
  try {
    await setShareToken(createAdminClient(), token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof TricountError) {
      console.error(error);
      return jsonError(502, "Tricount hat den Link nicht angenommen. Stimmt er noch?");
    }
    return serverError(error);
  }
}
