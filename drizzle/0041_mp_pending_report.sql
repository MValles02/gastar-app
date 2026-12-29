ALTER TABLE "mp_sync_state" ADD COLUMN "pending_report" jsonb;--> statement-breakpoint
ALTER TABLE "mp_sync_state" ADD COLUMN "report_error" text;