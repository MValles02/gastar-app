CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE INDEX "financial_accounts_owner_id_idx" ON "financial_accounts" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "import_items_account_id_idx" ON "import_items" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "import_items_movement_id_idx" ON "import_items" USING btree ("movement_id");--> statement-breakpoint
CREATE INDEX "import_rules_category_id_idx" ON "import_rules" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "import_rules_counter_account_id_idx" ON "import_rules" USING btree ("counter_account_id");--> statement-breakpoint
CREATE INDEX "plan_category_limits_category_id_idx" ON "plan_category_limits" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "recurring_movements_account_id_idx" ON "recurring_movements" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "recurring_movements_category_id_idx" ON "recurring_movements" USING btree ("category_id");