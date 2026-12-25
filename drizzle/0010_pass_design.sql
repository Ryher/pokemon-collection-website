ALTER TABLE "members" ADD COLUMN "pass_frame" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "pass_text" text;--> statement-breakpoint

-- Members choose frame and text color of their own pass (RLS from 0001 limits it to the own row).
GRANT UPDATE ("pass_frame", "pass_text") ON "public"."members" TO authenticated;
