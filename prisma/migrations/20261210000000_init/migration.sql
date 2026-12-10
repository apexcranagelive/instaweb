-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- CreateTable: unban_requests
CREATE TABLE "unban_requests" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "uid" VARCHAR(15) NOT NULL,
    "nickname" VARCHAR(32) NOT NULL DEFAULT '',
    "region" VARCHAR(64) NOT NULL,
    "issue_type" VARCHAR(120) NOT NULL,
    "details" VARCHAR(500) NOT NULL DEFAULT '',
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "admin_note" VARCHAR(500) NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "unban_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable: admin_users
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "username" VARCHAR(64) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "salt" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: admin_activity_logs
CREATE TABLE "admin_activity_logs" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "admin_username" VARCHAR(64) NOT NULL,
    "admin_user_id" TEXT,
    "action" VARCHAR(64) NOT NULL,
    "target_request_id" VARCHAR(32),
    "request_ref_id" TEXT,
    "details" VARCHAR(500) NOT NULL,

    CONSTRAINT "admin_activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "unban_requests_request_id_key" ON "unban_requests"("request_id");
CREATE INDEX "unban_requests_uid_idx" ON "unban_requests"("uid");
CREATE INDEX "unban_requests_status_idx" ON "unban_requests"("status");
CREATE INDEX "unban_requests_created_at_idx" ON "unban_requests"("created_at");

CREATE UNIQUE INDEX "admin_users_username_key" ON "admin_users"("username");

CREATE INDEX "admin_activity_logs_timestamp_idx" ON "admin_activity_logs"("timestamp");
CREATE INDEX "admin_activity_logs_target_request_id_idx" ON "admin_activity_logs"("target_request_id");

-- AddForeignKey
ALTER TABLE "admin_activity_logs"
    ADD CONSTRAINT "admin_activity_logs_admin_user_id_fkey"
    FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "admin_activity_logs"
    ADD CONSTRAINT "admin_activity_logs_request_ref_id_fkey"
    FOREIGN KEY ("request_ref_id") REFERENCES "unban_requests"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
