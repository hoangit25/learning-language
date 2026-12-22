-- CreateTable
CREATE TABLE "course_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "language_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "course_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "course_categories_language_id_is_active_display_order_idx" ON "course_categories"("language_id", "is_active", "display_order");

-- CreateIndex
CREATE INDEX "course_categories_parent_id_idx" ON "course_categories"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "course_categories_language_id_slug_key" ON "course_categories"("language_id", "slug");

-- AddForeignKey
ALTER TABLE "course_categories" ADD CONSTRAINT "course_categories_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_categories" ADD CONSTRAINT "course_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "course_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
