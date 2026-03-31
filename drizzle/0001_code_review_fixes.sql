-- Code review fixes: missing indexes, constraints, and data integrity

-- Missing composite indexes (defined in Drizzle schema but absent from migration 0000)
CREATE INDEX IF NOT EXISTS "apps_platform_rating_idx" ON "apps" ("platform", "rating_count");
CREATE INDEX IF NOT EXISTS "apps_platform_created_idx" ON "apps" ("platform", "created_at");

-- Partial unique index: only one version per app can be marked as latest
CREATE UNIQUE INDEX IF NOT EXISTS "app_versions_latest_unique" ON "app_versions" ("app_id") WHERE is_latest = true;

-- Rating range constraint to prevent garbage data via direct DB access
ALTER TABLE "app_ratings" ADD CONSTRAINT "app_ratings_rating_check" CHECK (rating >= 1 AND rating <= 5);
