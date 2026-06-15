-- Split endpoint/network details out of environments.
CREATE TYPE "ComponentType" AS ENUM (
  'FRONTEND_WEB',
  'API_SERVICE',
  'GATEWAY',
  'BACKOFFICE',
  'DEMO_WEB',
  'ADMIN_PORTAL',
  'MOBILE_API',
  'PARTNER_API',
  'INTERNAL_SERVICE',
  'BATCH_SERVICE',
  'DATABASE',
  'REDIS',
  'QUEUE',
  'SFTP',
  'FILE_STORAGE',
  'OTHER'
);

ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CREATE_COMPONENT';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'UPDATE_COMPONENT';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'DISABLE_COMPONENT';
ALTER TYPE "AuditTargetType" ADD VALUE IF NOT EXISTS 'COMPONENT';

CREATE TABLE "components" (
  "id" TEXT NOT NULL,
  "system_id" TEXT NOT NULL,
  "environment_id" TEXT NOT NULL,
  "component_name" TEXT NOT NULL,
  "component_type" "ComponentType" NOT NULL,
  "url" TEXT,
  "domain" TEXT,
  "public_ip" TEXT,
  "local_ip" TEXT,
  "port" TEXT,
  "server_name" TEXT,
  "server_type" "ServerType",
  "status" "SystemStatus" NOT NULL DEFAULT 'ACTIVE',
  "remark" TEXT,
  "created_by" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_by" TEXT,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "components_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "components"
  ADD CONSTRAINT "components_system_id_fkey"
  FOREIGN KEY ("system_id") REFERENCES "systems"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "components"
  ADD CONSTRAINT "components_environment_id_fkey"
  FOREIGN KEY ("environment_id") REFERENCES "environments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "components_system_id_idx" ON "components"("system_id");
CREATE INDEX "components_environment_id_idx" ON "components"("environment_id");

ALTER TABLE "credentials" ADD COLUMN "component_id" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN "component_id" TEXT;

CREATE INDEX "credentials_component_id_idx" ON "credentials"("component_id");
CREATE INDEX "audit_logs_component_id_idx" ON "audit_logs"("component_id");

ALTER TABLE "credentials"
  ADD CONSTRAINT "credentials_component_id_fkey"
  FOREIGN KEY ("component_id") REFERENCES "components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_logs"
  ADD CONSTRAINT "audit_logs_component_id_fkey"
  FOREIGN KEY ("component_id") REFERENCES "components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Build one component from each legacy environment row that had endpoint-like data.
INSERT INTO "components" (
  "id",
  "system_id",
  "environment_id",
  "component_name",
  "component_type",
  "url",
  "domain",
  "public_ip",
  "local_ip",
  "port",
  "server_name",
  "server_type",
  "status",
  "remark",
  "created_by",
  "created_at",
  "updated_by",
  "updated_at",
  "deleted_at"
)
SELECT
  'cmpt_' || substr(md5(e."id" || coalesce(e."domain", '') || coalesce(e."web_url", '') || coalesce(e."api_url", '') || coalesce(e."admin_url", '')), 1, 20),
  e."system_id",
  e."id",
  coalesce(s."system_name", s."system_code") || ' ' || e."environment_name" || ' ' ||
    CASE
      WHEN e."admin_url" IS NOT NULL AND e."admin_url" <> '' THEN 'Admin'
      WHEN e."api_url" IS NOT NULL AND e."api_url" <> '' THEN 'API'
      WHEN e."web_url" IS NOT NULL AND e."web_url" <> '' THEN 'Web'
      WHEN e."server_type" = 'DB_SERVER' THEN 'Database'
      WHEN e."server_type" = 'REDIS' THEN 'Redis'
      WHEN e."server_type" = 'QUEUE' THEN 'Queue'
      WHEN e."server_type" = 'SFTP' THEN 'SFTP'
      ELSE 'Component'
    END,
  CASE
    WHEN e."admin_url" IS NOT NULL AND e."admin_url" <> '' THEN 'BACKOFFICE'::"ComponentType"
    WHEN e."api_url" IS NOT NULL AND e."api_url" <> '' THEN 'API_SERVICE'::"ComponentType"
    WHEN e."web_url" IS NOT NULL AND e."web_url" <> '' THEN 'FRONTEND_WEB'::"ComponentType"
    WHEN e."server_type" = 'DB_SERVER' THEN 'DATABASE'::"ComponentType"
    WHEN e."server_type" = 'REDIS' THEN 'REDIS'::"ComponentType"
    WHEN e."server_type" = 'QUEUE' THEN 'QUEUE'::"ComponentType"
    WHEN e."server_type" = 'SFTP' THEN 'SFTP'::"ComponentType"
    WHEN e."server_type" = 'FILE_SERVER' THEN 'FILE_STORAGE'::"ComponentType"
    ELSE 'OTHER'::"ComponentType"
  END,
  nullif(coalesce(nullif(e."web_url", ''), nullif(e."api_url", ''), nullif(e."admin_url", ''), nullif(e."health_check_url", '')), ''),
  nullif(e."domain", ''),
  nullif(e."public_ip", ''),
  nullif(e."local_ip", ''),
  nullif(e."port", ''),
  nullif(e."server_name", ''),
  e."server_type",
  e."status",
  e."remark",
  e."created_by",
  e."created_at",
  e."updated_by",
  e."updated_at",
  e."deleted_at"
FROM "environments" e
JOIN "systems" s ON s."id" = e."system_id"
WHERE e."web_url" IS NOT NULL
   OR e."api_url" IS NOT NULL
   OR e."admin_url" IS NOT NULL
   OR e."health_check_url" IS NOT NULL
   OR e."domain" IS NOT NULL
   OR e."public_ip" IS NOT NULL
   OR e."local_ip" IS NOT NULL
   OR e."server_name" IS NOT NULL
   OR e."server_type" IS NOT NULL
   OR e."port" IS NOT NULL
   OR e."database_name" IS NOT NULL
   OR e."sftp_path" IS NOT NULL
ON CONFLICT DO NOTHING;

-- Choose one canonical environment per system/name, preferring active and oldest rows.
CREATE TEMP TABLE "_environment_canonical" AS
SELECT
  "id" AS "old_id",
  first_value("id") OVER (
    PARTITION BY "system_id", "environment_name"
    ORDER BY CASE WHEN "deleted_at" IS NULL THEN 0 ELSE 1 END,
             CASE "status" WHEN 'ACTIVE' THEN 0 WHEN 'INACTIVE' THEN 1 ELSE 2 END,
             "created_at",
             "id"
  ) AS "new_id"
FROM "environments";

UPDATE "credentials" c
SET "environment_id" = m."new_id"
FROM "_environment_canonical" m
WHERE c."environment_id" = m."old_id"
  AND m."old_id" <> m."new_id";

UPDATE "audit_logs" a
SET "environment_id" = m."new_id"
FROM "_environment_canonical" m
WHERE a."environment_id" = m."old_id"
  AND m."old_id" <> m."new_id";

UPDATE "components" c
SET "environment_id" = m."new_id"
FROM "_environment_canonical" m
WHERE c."environment_id" = m."old_id"
  AND m."old_id" <> m."new_id";

DELETE FROM "components" c
USING "components" kept
WHERE c."id" <> kept."id"
  AND c."environment_id" = kept."environment_id"
  AND c."domain" IS NOT NULL
  AND c."domain" = kept."domain"
  AND (
    kept."created_at" < c."created_at"
    OR (kept."created_at" = c."created_at" AND kept."id" < c."id")
  );

DELETE FROM "environments" e
USING "_environment_canonical" m
WHERE e."id" = m."old_id"
  AND m."old_id" <> m."new_id";

DROP TABLE "_environment_canonical";

CREATE UNIQUE INDEX "environments_system_id_environment_name_key" ON "environments"("system_id", "environment_name");
CREATE UNIQUE INDEX "components_environment_id_domain_key" ON "components"("environment_id", "domain");

ALTER TABLE "environments"
  DROP COLUMN IF EXISTS "web_url",
  DROP COLUMN IF EXISTS "api_url",
  DROP COLUMN IF EXISTS "admin_url",
  DROP COLUMN IF EXISTS "domain",
  DROP COLUMN IF EXISTS "public_ip",
  DROP COLUMN IF EXISTS "local_ip",
  DROP COLUMN IF EXISTS "server_name",
  DROP COLUMN IF EXISTS "server_type",
  DROP COLUMN IF EXISTS "port",
  DROP COLUMN IF EXISTS "database_name",
  DROP COLUMN IF EXISTS "sftp_path",
  DROP COLUMN IF EXISTS "health_check_url";
