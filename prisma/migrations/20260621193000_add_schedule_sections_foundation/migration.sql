-- CreateTable
CREATE TABLE "schedule_sections" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "schedule_sections_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "weekly_slots"
ALTER COLUMN "package_type" DROP NOT NULL;

-- AlterTable
ALTER TABLE "weekly_slots"
ADD COLUMN "schedule_section_id" TEXT;

-- AddForeignKey
ALTER TABLE "schedule_sections"
ADD CONSTRAINT "schedule_sections_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_slots"
ADD CONSTRAINT "weekly_slots_schedule_section_id_fkey"
FOREIGN KEY ("schedule_section_id") REFERENCES "schedule_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
