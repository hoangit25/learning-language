/* eslint-disable no-console -- CLI preparation script; progress output is intentional. */
/**
 * Prepares the dedicated e2e database (P2-12): creates it when missing, applies every
 * committed migration and seeds the role/permission matrix. Safe to run repeatedly.
 *
 * Target resolution: TEST_DATABASE_URL, otherwise the developer DATABASE_URL with its
 * database name replaced by `polyglot_academy_test`, otherwise a localhost default.
 */
import { execSync } from 'node:child_process';

import { PrismaClient } from '@prisma/client';

const FALLBACK_URL =
  'postgresql://postgres:postgres@localhost:5432/polyglot_academy_test?schema=public';

function resolveTestUrl(): string {
  if (process.env.TEST_DATABASE_URL) {
    return process.env.TEST_DATABASE_URL;
  }

  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    url.pathname = '/polyglot_academy_test';
    return url.toString();
  }

  return FALLBACK_URL;
}

async function ensureDatabase(url: string): Promise<void> {
  const parsed = new URL(url);
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));

  if (!databaseName) {
    throw new Error('The test database URL has no database name.');
  }

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';

  const admin = new PrismaClient({ datasources: { db: { url: adminUrl.toString() } } });

  try {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${databaseName.replace(/"/g, '""')}"`);
    console.log(`[e2e] created database ${databaseName}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (!/already exists/i.test(message)) {
      throw error;
    }
  } finally {
    await admin.$disconnect();
  }
}

function run(command: string, databaseUrl: string): void {
  console.log(`[e2e] ${command}`);
  execSync(command, {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}

async function main(): Promise<void> {
  const url = resolveTestUrl();

  await ensureDatabase(url);
  run('pnpm exec prisma migrate deploy', url);
  run('pnpm exec prisma db seed', url);

  console.log('[e2e] database ready');
}

void main().catch((error: unknown) => {
  console.error('[e2e] preparation failed:', error);
  process.exitCode = 1;
});
