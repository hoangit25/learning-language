-- Development database bootstrap for Polyglot Academy.
--
-- Only PostgreSQL extensions are created here. Application tables, enum types and
-- indexes are created exclusively through Prisma migrations (DEC-007, AGENTS.md 3.5).
-- Do not add DDL for application objects to this file: hand-written DDL will collide
-- with the first migration and bypass the review history.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
