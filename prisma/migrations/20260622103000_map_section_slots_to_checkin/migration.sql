-- AlterTable
ALTER TABLE "checkin_records"
ALTER COLUMN "package_type" DROP NOT NULL;

-- AlterTable
ALTER TABLE "checkin_records"
ADD COLUMN "schedule_section_id" TEXT,
ADD COLUMN "schedule_section_slot_id" TEXT;

-- AddForeignKey
ALTER TABLE "checkin_records"
ADD CONSTRAINT "checkin_records_schedule_section_id_fkey"
FOREIGN KEY ("schedule_section_id") REFERENCES "schedule_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkin_records"
ADD CONSTRAINT "checkin_records_schedule_section_slot_id_fkey"
FOREIGN KEY ("schedule_section_slot_id") REFERENCES "schedule_section_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;
