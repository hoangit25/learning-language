-- CreateEnum
CREATE TYPE "course_status" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "courses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "language_id" UUID NOT NULL,
    "category_id" UUID,
    "level_id" UUID,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "short_description" VARCHAR(300),
    "thumbnail_url" VARCHAR(500),
    "status" "course_status" NOT NULL DEFAULT 'DRAFT',
    "is_free" BOOLEAN NOT NULL DEFAULT false,
    "price_vnd" INTEGER NOT NULL DEFAULT 0,
    "estimated_hours" INTEGER,
    "learning_objectives" TEXT[],
    "prerequisites" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "published_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "courses_language_id_status_idx" ON "courses"("language_id", "status");

-- CreateIndex
CREATE INDEX "courses_category_id_idx" ON "courses"("category_id");

-- CreateIndex
CREATE INDEX "courses_level_id_idx" ON "courses"("level_id");

-- CreateIndex
CREATE UNIQUE INDEX "courses_language_id_slug_key" ON "courses"("language_id", "slug");

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "course_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "proficiency_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraints (not expressible in the Prisma schema).
ALTER TABLE "courses" ADD CONSTRAINT "courses_price_vnd_non_negative" CHECK ("price_vnd" >= 0);
ALTER TABLE "courses" ADD CONSTRAINT "courses_estimated_hours_non_negative" CHECK ("estimated_hours" IS NULL OR "estimated_hours" >= 0);
ALTER TABLE "courses" ADD CONSTRAINT "courses_version_positive" CHECK ("version" >= 1);

