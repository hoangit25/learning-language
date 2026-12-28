-- CreateTable
CREATE TABLE "lesson_vocabulary" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lesson_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lesson_vocabulary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lesson_vocabulary_lesson_id_vocabulary_id_key" ON "lesson_vocabulary"("lesson_id", "vocabulary_id");

-- CreateIndex
CREATE INDEX "lesson_vocabulary_lesson_id_display_order_idx" ON "lesson_vocabulary"("lesson_id", "display_order");

-- CreateIndex
CREATE INDEX "lesson_vocabulary_vocabulary_id_idx" ON "lesson_vocabulary"("vocabulary_id");

-- AddForeignKey
ALTER TABLE "lesson_vocabulary" ADD CONSTRAINT "lesson_vocabulary_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_vocabulary" ADD CONSTRAINT "lesson_vocabulary_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabulary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraints (not expressible in the Prisma schema).
ALTER TABLE "lesson_vocabulary" ADD CONSTRAINT "lesson_vocabulary_display_order_non_negative" CHECK ("display_order" >= 0);
