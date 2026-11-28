CREATE TABLE IF NOT EXISTS "organizations" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "plan" text DEFAULT 'trial' NOT NULL,
  "run_credits" integer DEFAULT 10 NOT NULL,
  "runs_used" integer DEFAULT 0 NOT NULL,
  "encrypted_github_token" text,
  "encrypted_openrouter_key" text,
  "ollama_url" text DEFAULT '' NOT NULL,
  "slack_webhook_url" text DEFAULT '' NOT NULL,
  "notification_email" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "organizations_slug_unique" UNIQUE ("slug")
);

INSERT INTO "organizations" ("id", "name", "slug", "plan", "run_credits", "runs_used")
VALUES ('org-default', 'Default Workspace', 'default-workspace', 'enterprise', -1, 0)
ON CONFLICT ("id") DO NOTHING;

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "organization_id" text DEFAULT 'org-default' NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_hash" text;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "organization_id" text DEFAULT 'org-default' NOT NULL;
ALTER TABLE "documents" ADD COLUMN IF NOT EXISTS "organization_id" text DEFAULT 'org-default' NOT NULL;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "organization_id" text DEFAULT 'org-default' NOT NULL;
ALTER TABLE "audit_events" ADD COLUMN IF NOT EXISTS "organization_id" text DEFAULT 'org-default' NOT NULL;
ALTER TABLE "pipeline_jobs" ADD COLUMN IF NOT EXISTS "organization_id" text DEFAULT 'org-default' NOT NULL;

INSERT INTO "users" ("id", "organization_id", "name", "email", "role")
VALUES ('u-system', 'org-default', 'Docline Pipeline', 'system@localhost', 'SYSTEM')
ON CONFLICT DO NOTHING;

UPDATE "users" SET "organization_id" = 'org-default' WHERE "organization_id" IS NULL;
UPDATE "products" SET "organization_id" = 'org-default' WHERE "organization_id" IS NULL;
UPDATE "documents" d SET "organization_id" = COALESCE(
  (SELECT p."organization_id" FROM "products" p WHERE p."id" = d."product_id"),
  'org-default'
);
UPDATE "sessions" s SET "organization_id" = COALESCE(
  (SELECT p."organization_id" FROM "products" p WHERE p."id" = s."product_id"),
  'org-default'
);
UPDATE "audit_events" a SET "organization_id" = COALESCE(
  (SELECT s."organization_id" FROM "sessions" s WHERE s."id" = a."session_id"),
  'org-default'
);
UPDATE "pipeline_jobs" j SET "organization_id" = COALESCE(
  (SELECT p."organization_id" FROM "products" p WHERE p."id" = j."payload"->>'productId'),
  'org-default'
);

DROP INDEX IF EXISTS "products_slug_unique";
CREATE UNIQUE INDEX IF NOT EXISTS "products_slug_unique" ON "products" ("organization_id", "slug");
ALTER TABLE "pipeline_jobs" DROP CONSTRAINT IF EXISTS "pipeline_jobs_dedupe_key_key";
ALTER TABLE "pipeline_jobs" DROP CONSTRAINT IF EXISTS "pipeline_jobs_dedupe_key_unique";
DROP INDEX IF EXISTS "pipeline_jobs_dedupe_key_unique";
CREATE UNIQUE INDEX IF NOT EXISTS "pipeline_jobs_org_dedupe_unique" ON "pipeline_jobs" ("organization_id", "dedupe_key");
CREATE INDEX IF NOT EXISTS "users_organization_idx" ON "users" ("organization_id");
CREATE INDEX IF NOT EXISTS "products_organization_idx" ON "products" ("organization_id");
CREATE INDEX IF NOT EXISTS "documents_organization_idx" ON "documents" ("organization_id");
CREATE INDEX IF NOT EXISTS "sessions_organization_idx" ON "sessions" ("organization_id");
CREATE INDEX IF NOT EXISTS "audit_events_organization_idx" ON "audit_events" ("organization_id");
CREATE INDEX IF NOT EXISTS "pipeline_jobs_organization_idx" ON "pipeline_jobs" ("organization_id");
