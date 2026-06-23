-- AlterTable
ALTER TABLE "schedule_sections"
ADD COLUMN "entitlement_type" "PackageType",
ADD COLUMN "lesson_package_id" TEXT,
ADD COLUMN "booking_package_id" TEXT;

-- AddForeignKey
ALTER TABLE "schedule_sections"
ADD CONSTRAINT "schedule_sections_lesson_package_id_fkey"
FOREIGN KEY ("lesson_package_id") REFERENCES "lesson_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_sections"
ADD CONSTRAINT "schedule_sections_booking_package_id_fkey"
FOREIGN KEY ("booking_package_id") REFERENCES "booking_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
