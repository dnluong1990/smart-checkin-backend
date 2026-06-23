CREATE TYPE "ScheduleSectionSlotStatus" AS ENUM (
    'planned',
    'checked_in',
    'cancelled',
    'locked'
);

ALTER TABLE "schedule_section_slots"
ADD COLUMN "status" "ScheduleSectionSlotStatus" NOT NULL DEFAULT 'planned';
