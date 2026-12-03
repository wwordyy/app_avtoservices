ALTER TABLE "users" ADD COLUMN "must_change_password" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "clients" ADD COLUMN "must_change_password" BOOLEAN NOT NULL DEFAULT false;
