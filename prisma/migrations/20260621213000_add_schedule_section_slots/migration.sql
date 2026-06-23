-- CreateTable
CREATE TABLE "schedule_section_slots" (
    "id" TEXT NOT NULL,
    "schedule_section_id" TEXT NOT NULL,
    "slot_date" DATE NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "time_start" TIME NOT NULL,
    "time_end" TIME NOT NULL,
    "court_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_section_slots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "schedule_section_slots_schedule_section_id_slot_date_idx"
ON "schedule_section_slots"("schedule_section_id", "slot_date");

-- AddForeignKey
ALTER TABLE "schedule_section_slots"
ADD CONSTRAINT "schedule_section_slots_schedule_section_id_fkey"
FOREIGN KEY ("schedule_section_id") REFERENCES "schedule_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_section_slots"
ADD CONSTRAINT "schedule_section_slots_court_id_fkey"
FOREIGN KEY ("court_id") REFERENCES "courts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
