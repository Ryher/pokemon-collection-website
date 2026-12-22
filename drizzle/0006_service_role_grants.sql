-- Newer Supabase projects no longer grant new tables to the API roles automatically.
-- The service role (cron, Tricount routes, setup script; server-side only) needs them explicitly.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "public" TO service_role;
--> statement-breakpoint
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA "public" TO service_role;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA "public" GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA "public" GRANT EXECUTE ON FUNCTIONS TO service_role;
