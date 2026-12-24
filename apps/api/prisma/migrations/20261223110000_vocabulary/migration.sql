-- CreateTable
CREATE TABLE "vocabulary" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "language_id" UUID NOT NULL,
    "term" VARCHAR(200) NOT NULL,
    "reading" VARCHAR(200),
    "part_of_speech" VARCHAR(50),
    "definition" TEXT NOT NULL,
    "examples" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "vocabulary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vocabulary_language_id_term_key" ON "vocabulary"("language_id", "term");

-- CreateIndex
CREATE INDEX "vocabulary_language_id_is_active_idx" ON "vocabulary"("language_id", "is_active");

-- CreateTable
CREATE TABLE "vocabulary_translations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "vocabulary_id" UUID NOT NULL,
    "language_code" VARCHAR(10) NOT NULL,
    "translation" VARCHAR(500) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "vocabulary_translations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vocabulary_translations_vocabulary_id_language_code_key" ON "vocabulary_translations"("vocabulary_id", "language_code");

-- CreateIndex
CREATE INDEX "vocabulary_translations_vocabulary_id_idx" ON "vocabulary_translations"("vocabulary_id");

-- AddForeignKey
ALTER TABLE "vocabulary" ADD CONSTRAINT "vocabulary_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_translations" ADD CONSTRAINT "vocabulary_translations_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabulary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain check constraints (not expressible in the Prisma schema).
ALTER TABLE "vocabulary" ADD CONSTRAINT "vocabulary_difficulty_range" CHECK ("difficulty" BETWEEN 1 AND 5);
