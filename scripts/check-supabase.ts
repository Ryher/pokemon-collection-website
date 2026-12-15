/**
 * Checks the Supabase connection and the auth settings that matter for Spec 4.7.
 * Prints only statuses, never keys.
 * Run: npx tsx --env-file=.env.local scripts/check-supabase.ts
 */
async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) throw new Error("Supabase env vars missing in .env.local");

  const host = new URL(url).host;
  console.log(`Project host:          ${host.replace(/^[^.]+/, "***")}`);

  // 1. Public key works and auth is reachable
  const settingsRes = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } });
  console.log(`Auth reachable (anon): ${settingsRes.status}`);
  if (settingsRes.ok) {
    const s = (await settingsRes.json()) as {
      disable_signup?: boolean;
      external?: Record<string, boolean>;
      mailer_autoconfirm?: boolean;
    };
    console.log(
      `Sign-up disabled:      ${s.disable_signup ? "ja ✓" : "NEIN ✗ (Authentication → Sign In / Providers → 'Allow new users to sign up' ausschalten)"}`,
    );
    console.log(`Email login enabled:   ${s.external?.email ? "ja ✓" : "nein ✗"}`);
  }

  // 2. Secret key works (admin endpoint, lists at most 1 user, prints only the count)
  const adminRes = await fetch(`${url}/auth/v1/admin/users?per_page=1`, {
    headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
  });
  console.log(`Secret key valid:      ${adminRes.ok ? "ja ✓" : `nein ✗ (${adminRes.status})`}`);
  if (adminRes.ok) {
    const body = (await adminRes.json()) as { users?: unknown[]; total?: number };
    console.log(`Users so far:          ${body.total ?? body.users?.length ?? "?"}`);
  }

  // 3. Data API with the public key (no tables yet -> anything but 401/403 means reachable)
  const restRes = await fetch(`${url}/rest/v1/`, { headers: { apikey: anonKey } });
  console.log(`Data API (anon):       ${restRes.status}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
