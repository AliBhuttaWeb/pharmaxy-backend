-- CreateEnum
CREATE TYPE "contact_request_status" AS ENUM ('NEW', 'CONTACTED', 'DEMO_SCHEDULED', 'CLOSED');

-- CreateTable
CREATE TABLE "contact_requests" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "pharmacy_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(30),
    "branch_count" VARCHAR(30) NOT NULL,
    "preferred_plan" VARCHAR(100),
    "message" TEXT NOT NULL,
    "status" "contact_request_status" NOT NULL DEFAULT 'NEW',
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "admin_notes" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contact_requests_email_idx" ON "contact_requests"("email");

-- CreateIndex
CREATE INDEX "contact_requests_status_idx" ON "contact_requests"("status");

-- CreateIndex
CREATE INDEX "contact_requests_is_read_idx" ON "contact_requests"("is_read");

-- CreateIndex
CREATE INDEX "contact_requests_deleted_at_idx" ON "contact_requests"("deleted_at");

-- CreateIndex
CREATE INDEX "contact_requests_created_at_idx" ON "contact_requests"("created_at");
