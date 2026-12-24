-- CreateEnum
CREATE TYPE "exercise_type" AS ENUM ('MULTIPLE_CHOICE', 'FILL_IN_BLANK', 'TRUE_FALSE');

-- CreateTable
CREATE TABLE "exercises" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lesson_id" UUID,
    "type" "exercise_type" NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB,
    "correct_answer" JSONB NOT NULL,
    "explanation" TEXT,
    "points" INTEGER NOT NULL DEFAULT 1,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "exercises_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exercises_lesson_id_display_order_idx" ON "exercises"("lesson_id", "display_order");

-- AddForeignKey
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraints (not expressible in the Prisma schema).
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_points_range" CHECK ("points" BETWEEN 1 AND 100);
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_display_order_non_negative" CHECK ("display_order" >= 0);
