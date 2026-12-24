-- CreateTable
CREATE TABLE "grammar_points" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "language_id" UUID NOT NULL,
    "level_id" UUID,
    "title" VARCHAR(200) NOT NULL,
    "explanation" TEXT NOT NULL,
    "structure" VARCHAR(500),
    "examples" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "exceptions" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "grammar_points_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "grammar_points_language_id_title_key" ON "grammar_points"("language_id", "title");

-- CreateIndex
CREATE INDEX "grammar_points_language_id_is_active_display_order_idx" ON "grammar_points"("language_id", "is_active", "display_order");

-- CreateIndex
CREATE INDEX "grammar_points_level_id_idx" ON "grammar_points"("level_id");

-- AddForeignKey
ALTER TABLE "grammar_points" ADD CONSTRAINT "grammar_points_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grammar_points" ADD CONSTRAINT "grammar_points_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "proficiency_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraint (not expressible in the Prisma schema).
ALTER TABLE "grammar_points" ADD CONSTRAINT "grammar_points_display_order_non_negative" CHECK ("display_order" >= 0);
