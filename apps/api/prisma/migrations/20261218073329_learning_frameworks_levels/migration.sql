-- CreateTable
CREATE TABLE "learning_frameworks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "language_id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "learning_frameworks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "framework_versions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "framework_id" UUID NOT NULL,
    "version" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "framework_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proficiency_levels" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "framework_version_id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "min_score" INTEGER,
    "max_score" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "proficiency_levels_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "learning_frameworks_language_id_is_active_idx" ON "learning_frameworks"("language_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "learning_frameworks_language_id_code_key" ON "learning_frameworks"("language_id", "code");

-- CreateIndex
CREATE INDEX "framework_versions_framework_id_is_active_idx" ON "framework_versions"("framework_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "framework_versions_framework_id_version_key" ON "framework_versions"("framework_id", "version");

-- CreateIndex
CREATE INDEX "proficiency_levels_framework_version_id_display_order_idx" ON "proficiency_levels"("framework_version_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "proficiency_levels_framework_version_id_code_key" ON "proficiency_levels"("framework_version_id", "code");

-- AddForeignKey
ALTER TABLE "learning_frameworks" ADD CONSTRAINT "learning_frameworks_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "framework_versions" ADD CONSTRAINT "framework_versions_framework_id_fkey" FOREIGN KEY ("framework_id") REFERENCES "learning_frameworks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proficiency_levels" ADD CONSTRAINT "proficiency_levels_framework_version_id_fkey" FOREIGN KEY ("framework_version_id") REFERENCES "framework_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
