CREATE TABLE "stored_files" (
    "name" VARCHAR(255) NOT NULL,
    "content" BYTEA NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("name")
);

CREATE TABLE "app_logs" (
    "id_log" BIGSERIAL NOT NULL,
    "at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "level" VARCHAR(10) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "extra" JSONB,
    CONSTRAINT "app_logs_pkey" PRIMARY KEY ("id_log")
);

CREATE INDEX "app_logs_at_idx" ON "app_logs"("at");
