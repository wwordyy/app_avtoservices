ALTER TABLE "clients" ADD COLUMN "banned_at" TIMESTAMP(6);
ALTER TABLE "clients" ADD COLUMN "ban_reason" VARCHAR(500);
