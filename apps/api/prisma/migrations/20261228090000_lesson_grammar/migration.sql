-- CreateTable
CREATE TABLE "lesson_grammar" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lesson_id" UUID NOT NULL,
    "grammar_point_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lesson_grammar_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lesson_grammar_lesson_id_grammar_point_id_key" ON "lesson_grammar"("lesson_id", "grammar_point_id");

-- CreateIndex
CREATE INDEX "lesson_grammar_lesson_id_display_order_idx" ON "lesson_grammar"("lesson_id", "display_order");

-- CreateIndex
CREATE INDEX "lesson_grammar_grammar_point_id_idx" ON "lesson_grammar"("grammar_point_id");

-- AddForeignKey
ALTER TABLE "lesson_grammar" ADD CONSTRAINT "lesson_grammar_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_grammar" ADD CONSTRAINT "lesson_grammar_grammar_point_id_fkey" FOREIGN KEY ("grammar_point_id") REFERENCES "grammar_points"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraints (not expressible in the Prisma schema).
ALTER TABLE "lesson_grammar" ADD CONSTRAINT "lesson_grammar_display_order_non_negative" CHECK ("display_order" >= 0);
