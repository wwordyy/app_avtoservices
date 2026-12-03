ALTER TABLE "roles" ADD COLUMN "access" VARCHAR(50);

UPDATE "roles" SET "access" = "name" WHERE "access" IS NULL;

ALTER TABLE "roles" ALTER COLUMN "access" SET NOT NULL;

ALTER TABLE "roles"
    ADD CONSTRAINT "roles_access_check"
    CHECK ("access" IN ('администратор', 'администратор БД', 'мастер-приёмщик', 'механик', 'кладовщик'));

ALTER TABLE "users" ADD COLUMN "pd_consent_at" TIMESTAMP(6);

ALTER TABLE "clients" ADD COLUMN "pd_consent_at" TIMESTAMP(6);

CREATE TABLE "app_settings" (
    "key" VARCHAR(50) NOT NULL,
    "value" VARCHAR(100) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
);

INSERT INTO "app_settings" ("key", "value") VALUES ('password_algo', 'bcrypt');
