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

interface SeedLevel {
  code: string;
  name: string;
  displayOrder: number;
}

interface SeedVersion {
  version: string;
  name: string;
  levels: SeedLevel[];
}

interface SeedFramework {
  languageCode: string;
  code: string;
  name: string;
  description: string;
  versions: SeedVersion[];
}

function numberedLevels(
  prefix: string,
  codes: string[],
  displayName: (code: string) => string
): SeedLevel[] {
  return codes.map((code, index) => ({
    code: `${prefix}${code}`,
    name: displayName(code),
    displayOrder: index + 1,
  }));
}

const CEFR_LEVELS: SeedLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((code, index) => ({
  code,
  name: code,
  displayOrder: index + 1,
}));

const JLPT_LEVELS: SeedLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'].map((code, index) => ({
  code,
  name: code,
  displayOrder: index + 1,
}));

const FRAMEWORKS: SeedFramework[] = [
  {
    languageCode: 'en',
    code: 'CEFR',
    name: 'Common European Framework of Reference',
    description: 'CEFR proficiency levels A1 to C2.',
    versions: [{ version: '2020', name: 'CEFR Companion Volume (2020)', levels: CEFR_LEVELS }],
  },
  {
    languageCode: 'ja',
    code: 'JLPT',
    name: 'Japanese-Language Proficiency Test',
    description: 'JLPT levels N5 (beginner) to N1 (advanced).',
    versions: [{ version: '2010', name: 'JLPT current format (2010)', levels: JLPT_LEVELS }],
  },
  {
    languageCode: 'zh',
    code: 'HSK',
    name: 'Hanyu Shuiping Kaoshi',
    description: 'HSK 2.0 levels 1 to 6 (DEC-023).',
    versions: [
      {
        version: '2.0',
        name: 'HSK 2.0 (six levels)',
        levels: numberedLevels('HSK', ['1', '2', '3', '4', '5', '6'], (code) => `HSK ${code}`),
      },
    ],
  },
  {
    languageCode: 'ko',
    code: 'TOPIK',
    name: 'Test of Proficiency in Korean',
    description: 'TOPIK levels 1 to 6 (TOPIK I levels 1-2, TOPIK II levels 3-6).',
    versions: [
      {
        version: '2014',
        name: 'TOPIK I/II format (2014)',
        levels: numberedLevels('TOPIK', ['1', '2', '3', '4', '5', '6'], (code) => `TOPIK ${code}`),
      },
    ],
  },
];

async function seedFrameworks(): Promise<{
  frameworks: number;
  versions: number;
  levels: number;
}> {
  const languages = await prisma.language.findMany({ select: { id: true, code: true } });
  const languageIds = new Map(languages.map((language) => [language.code, language.id] as const));

  let frameworks = 0;
  let versions = 0;
  let levels = 0;

  for (const framework of FRAMEWORKS) {
    const languageId = languageIds.get(framework.languageCode);

    if (!languageId) {
      throw new Error(`Language "${framework.languageCode}" was not seeded.`);
    }

    const storedFramework = await prisma.learningFramework.upsert({
      where: { languageId_code: { languageId, code: framework.code } },
      update: { name: framework.name, description: framework.description },
      create: {
        languageId,
        code: framework.code,
        name: framework.name,
        description: framework.description,
      },
      select: { id: true },
    });
    frameworks += 1;

    for (const version of framework.versions) {
      const storedVersion = await prisma.frameworkVersion.upsert({
        where: {
          frameworkId_version: { frameworkId: storedFramework.id, version: version.version },
        },
        update: { name: version.name },
        create: {
          frameworkId: storedFramework.id,
          version: version.version,
          name: version.name,
        },
        select: { id: true },
      });
      versions += 1;

      for (const level of version.levels) {
        await prisma.proficiencyLevel.upsert({
          where: {
            frameworkVersionId_code: {
              frameworkVersionId: storedVersion.id,
              code: level.code,
            },
          },
          update: { name: level.name, displayOrder: level.displayOrder },
          create: {
            frameworkVersionId: storedVersion.id,
            code: level.code,
            name: level.name,
            displayOrder: level.displayOrder,
          },
        });
        levels += 1;
      }
    }
  }

  return { frameworks, versions, levels };
}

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

interface SeedCategory {
  slug: string;
  name: string;
  displayOrder: number;
  children?: Array<{ slug: string; name: string; displayOrder: number }>;
}

const CATEGORIES: Record<string, SeedCategory[]> = {
  en: [
    { slug: 'general-english', name: 'General English', displayOrder: 1 },
    { slug: 'business-english', name: 'Business English', displayOrder: 2 },
    {
      slug: 'exam-preparation',
      name: 'Exam Preparation',
      displayOrder: 3,
      children: [
        { slug: 'ielts', name: 'IELTS', displayOrder: 1 },
        { slug: 'toefl', name: 'TOEFL', displayOrder: 2 },
      ],
    },
  ],
  ja: [
    { slug: 'general-japanese', name: 'General Japanese', displayOrder: 1 },
    { slug: 'business-japanese', name: 'Business Japanese', displayOrder: 2 },
    { slug: 'jlpt-preparation', name: 'JLPT Preparation', displayOrder: 3 },
  ],
  zh: [
    { slug: 'general-chinese', name: 'General Chinese', displayOrder: 1 },
    { slug: 'business-chinese', name: 'Business Chinese', displayOrder: 2 },
    { slug: 'hsk-preparation', name: 'HSK Preparation', displayOrder: 3 },
  ],
  ko: [
    { slug: 'general-korean', name: 'General Korean', displayOrder: 1 },
    { slug: 'business-korean', name: 'Business Korean', displayOrder: 2 },
    { slug: 'topik-preparation', name: 'TOPIK Preparation', displayOrder: 3 },
  ],
};

async function seedCategories(): Promise<number> {
  const languages = await prisma.language.findMany({ select: { id: true, code: true } });
  const languageIds = new Map(languages.map((language) => [language.code, language.id] as const));

  let total = 0;

  for (const [languageCode, categories] of Object.entries(CATEGORIES)) {
    const languageId = languageIds.get(languageCode);

    if (!languageId) {
      throw new Error(`Language "${languageCode}" was not seeded.`);
    }

    for (const category of categories) {
      const parent = await prisma.courseCategory.upsert({
        where: { languageId_slug: { languageId, slug: category.slug } },
        update: { name: category.name, displayOrder: category.displayOrder, parentId: null },
        create: {
          languageId,
          slug: category.slug,
          name: category.name,
          displayOrder: category.displayOrder,
          parentId: null,
        },
        select: { id: true },
      });
      total += 1;

      for (const child of category.children ?? []) {
        await prisma.courseCategory.upsert({
          where: { languageId_slug: { languageId, slug: child.slug } },
          update: {
            name: child.name,
            displayOrder: child.displayOrder,
            parentId: parent.id,
          },
          create: {
            languageId,
            slug: child.slug,
            name: child.name,
            displayOrder: child.displayOrder,
            parentId: parent.id,
          },
        });
        total += 1;
      }
    }
  }

  return total;
}

async function main(): Promise<void> {
  const roles = await seedRoles();
  const permissions = await seedPermissions();
  const mappings = await seedRolePermissions();
  const languages = await seedLanguages();
  const catalogue = await seedFrameworks();
  const categories = await seedCategories();

  console.log(
    `Seeded ${roles} roles, ${permissions} permissions, ${mappings} role-permission mappings, ` +
      `${languages} languages, ${catalogue.frameworks} frameworks, ${catalogue.versions} versions, ` +
      `${catalogue.levels} levels and ${categories} categories.`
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
