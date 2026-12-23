-- CreateTable
CREATE TABLE "lessons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "module_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(200) NOT NULL,
    "summary" VARCHAR(500),
    "content_blocks" JSONB NOT NULL,
    "content_version" INTEGER NOT NULL DEFAULT 1,
    "estimated_minutes" INTEGER NOT NULL DEFAULT 0,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lessons_module_id_slug_key" ON "lessons"("module_id", "slug");

-- CreateIndex
CREATE INDEX "lessons_module_id_display_order_idx" ON "lessons"("module_id", "display_order");

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "course_modules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraints (not expressible in the Prisma schema).
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_content_version_positive" CHECK ("content_version" >= 1);
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_estimated_minutes_non_negative" CHECK ("estimated_minutes" >= 0);
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_display_order_non_negative" CHECK ("display_order" >= 0);
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_version_positive" CHECK ("version" >= 1);
