import type { PrismaService } from '../../src/database/prisma.service.js';

/**
 * Shared E2E database reset helper covering all public tables (Phase 1..9+)
 * via a single PostgreSQL TRUNCATE ... CASCADE excluding _prisma_migrations (M4).
 */
export async function cleanDatabase(db: PrismaService): Promise<void> {
  const tables = await db.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename <> '_prisma_migrations'
  `;

  if (tables.length === 0) {
    return;
  }

  const quotedList = tables
    .map((t) => `"public"."${t.tablename.replace(/"/g, '""')}"`)
    .join(', ');

  await db.$executeRawUnsafe(
    `TRUNCATE TABLE ${quotedList} RESTART IDENTITY CASCADE`,
  );
}
