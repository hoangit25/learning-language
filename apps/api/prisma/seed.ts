/**
 * Identity reference data seed (DEC-016, DEC-017, DEC-022).
 *
 * Idempotent: safe to run repeatedly. It creates the approved role catalogue, the approved
 * permission catalogue and the approved role -> permission matrix. The matrix is
 * authoritative: mappings that are no longer listed are removed. The first administrator
 * account is created by an operator command with environment-supplied credentials (never
 * hardcoded here).
 *
 * Run with: pnpm --filter @polyglot/api run db:seed
 * (`packages/shared-config` must be built first; the root `pnpm db:seed` does that.)
 */
import { PrismaClient } from '@prisma/client';
import { CONSTANTS } from '@polyglot/shared-config';

const prisma = new PrismaClient();

const ROLE_DESCRIPTIONS: Record<string, string> = {
  STUDENT: 'Learner account; access to published content and enrolled courses.',
  CONTENT_EDITOR: 'Creates and edits content; cannot review or publish its own work.',
  CONTENT_REVIEWER: 'Reviews submitted content and approves or rejects it.',
  ADMIN: 'Administrative operations: users, catalogue, orders and moderation.',
  SUPER_ADMIN: 'Full system authority, including role assignment and security configuration.',
};

const P = CONSTANTS.PERMISSIONS;

const STUDENT_PERMISSIONS: readonly string[] = [
  P.USER_READ_SELF,
  P.USER_UPDATE_SELF,
  P.COURSE_READ_PUBLISHED,
  P.AI_USE,
  P.PAYMENT_READ,
  P.SUBSCRIPTION_READ,
];

const ADMIN_EXCLUDED: ReadonlySet<string> = new Set([
  P.ROLE_MANAGE,
  P.SYSTEM_CONFIG,
  P.USER_MANAGE_ROLES,
]);

const ALL_PERMISSIONS: readonly string[] = Object.values(P);

/** Approved matrix (DEC-022). Keep it in sync with docs/05 section 2. */
const ROLE_PERMISSIONS: Record<string, readonly string[]> = {
  STUDENT: STUDENT_PERMISSIONS,
  CONTENT_EDITOR: [
    ...STUDENT_PERMISSIONS,
    P.COURSE_CREATE,
    P.COURSE_UPDATE,
    P.CONTENT_CREATE,
    P.CONTENT_UPDATE,
    P.CONTENT_SUBMIT_REVIEW,
  ],
  CONTENT_REVIEWER: [P.COURSE_READ_PUBLISHED, P.COURSE_READ_ANY, P.CONTENT_REVIEW, P.AUDIT_READ],
  ADMIN: ALL_PERMISSIONS.filter((key) => !ADMIN_EXCLUDED.has(key)),
  SUPER_ADMIN: ALL_PERMISSIONS,
};

async function seedRoles(): Promise<number> {
  const names = Object.values(CONSTANTS.ROLES);

  for (const name of names) {
    await prisma.role.upsert({
      where: { name },
      update: { description: ROLE_DESCRIPTIONS[name] ?? null },
      create: { name, description: ROLE_DESCRIPTIONS[name] ?? null },
    });
  }

  return names.length;
}

async function seedPermissions(): Promise<number> {
  const keys = Object.values(CONSTANTS.PERMISSIONS);

  for (const key of keys) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key },
    });
  }

  return keys.length;
}

async function seedRolePermissions(): Promise<number> {
  const roles = await prisma.role.findMany({ select: { id: true, name: true } });
  const permissions = await prisma.permission.findMany({ select: { id: true, key: true } });

  const roleIds = new Map(roles.map((role) => [role.name, role.id] as const));
  const permissionIds = new Map(
    permissions.map((permission) => [permission.key, permission.id] as const)
  );

  let total = 0;

  for (const [roleName, keys] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleIds.get(roleName);

    if (!roleId) {
      throw new Error(`Role "${roleName}" was not seeded.`);
    }

    const desired = keys.map((key) => {
      const permissionId = permissionIds.get(key);

      if (!permissionId) {
        throw new Error(`Permission "${key}" was not seeded.`);
      }

      return permissionId;
    });

    await prisma.rolePermission.deleteMany({
      where: { roleId, permissionId: { notIn: desired } },
    });

    await prisma.rolePermission.createMany({
      data: desired.map((permissionId) => ({ roleId, permissionId })),
      skipDuplicates: true,
    });

    total += desired.length;
  }

  return total;
}

const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', displayOrder: 1 },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', displayOrder: 2 },
  { code: 'zh', name: 'Chinese', nativeName: '中文', displayOrder: 3 },
  { code: 'ko', name: 'Korean', nativeName: '한국어', displayOrder: 4 },
];

async function seedLanguages(): Promise<number> {
  for (const language of LANGUAGES) {
    await prisma.language.upsert({
      where: { code: language.code },
      update: {
        name: language.name,
        nativeName: language.nativeName,
        displayOrder: language.displayOrder,
      },
      create: language,
    });
  }

  return LANGUAGES.length;
}

async function main(): Promise<void> {
  const roles = await seedRoles();
  const permissions = await seedPermissions();
  const mappings = await seedRolePermissions();
  const languages = await seedLanguages();

  console.log(
    `Seeded ${roles} roles, ${permissions} permissions, ${mappings} role-permission mappings and ${languages} languages.`
  );
}

void main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
