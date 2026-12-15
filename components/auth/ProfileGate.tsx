import { redirect } from "next/navigation";
import { getMemberContext } from "@/lib/auth/member";

/**
 * Renders nothing; sends non-members to /kein-zugriff and members without a name to
 * /willkommen (first login, Spec 2.7). Wrap in <Suspense> (reads the session).
 */
export async function ProfileGate() {
  const ctx = await getMemberContext();
  if (!ctx) redirect("/kein-zugriff");
  if (!ctx.member.display_name) redirect("/willkommen");
  return null;
}
