import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

const localEnvPath = resolve(process.cwd(), '.env');
if (
  !process.env.DATABASE_URL &&
  existsSync(localEnvPath) &&
  typeof process.loadEnvFile === 'function'
) {
  process.loadEnvFile(localEnvPath);
}

const VALID_PLANS = new Set(['STARTER', 'PRO', 'BUSINESS']);

function parseArgs(argv) {
  const args = {
    email: '',
    plan: 'PRO',
    days: 60,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--email' && argv[i + 1]) {
      args.email = argv[++i].trim().toLowerCase();
    } else if (token === '--plan' && argv[i + 1]) {
      args.plan = argv[++i].trim().toUpperCase();
    } else if (token === '--days' && argv[i + 1]) {
      args.days = Number(argv[++i]);
    } else if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--help' || token === '-h') {
      printUsage();
      process.exit(0);
    }
  }

  return args;
}

function printUsage() {
  console.log(
    [
      'Grant or extend an Early-Access Pilot trial for a landlord account.',
      '',
      'Usage:',
      '  pnpm --filter @eirady/api billing:grant-pilot -- --email landlord@example.com [--plan PRO] [--days 60] [--dry-run]',
      '',
      'Options:',
      '  --email    Landlord account email (required)',
      '  --plan     STARTER | PRO | BUSINESS (default: PRO)',
      '  --days     Trial length in days from now, 1-365 (default: 60)',
      '  --dry-run  Preview the change without writing to the database',
    ].join('\n'),
  );
}

const opts = parseArgs(process.argv.slice(2));

if (!opts.email || !opts.email.includes('@')) {
  console.error('Error: --email is required and must be a valid email address.');
  printUsage();
  process.exit(1);
}

if (!VALID_PLANS.has(opts.plan)) {
  console.error(
    `Error: --plan must be one of ${Array.from(VALID_PLANS).join(', ')}. Received "${opts.plan}".`,
  );
  process.exit(1);
}

if (!Number.isInteger(opts.days) || opts.days < 1 || opts.days > 365) {
  console.error('Error: --days must be an integer between 1 and 365.');
  process.exit(1);
}

const prisma = new PrismaClient();

try {
  const user = await prisma.user.findUnique({
    where: { email: opts.email },
    include: { subscription: true },
  });

  if (!user) {
    console.error(`Error: No user found with email "${opts.email}".`);
    process.exit(1);
  }

  const now = new Date();
  const baseDate =
    user.subscription?.trialEndsAt &&
    user.subscription.trialEndsAt.getTime() > now.getTime()
      ? user.subscription.trialEndsAt
      : now;
  const trialEndsAt = new Date(
    baseDate.getTime() + opts.days * 24 * 60 * 60 * 1000,
  );

  console.log(
    `Target user: ${user.fullName} <${user.email}> (id=${user.id})`,
  );
  console.log(
    `Current subscription: plan=${user.subscription?.plan ?? 'NONE'}, status=${user.subscription?.status ?? 'NONE'}, trialEndsAt=${user.subscription?.trialEndsAt?.toISOString() ?? 'null'}`,
  );
  console.log(
    `Proposed pilot grant: plan=${opts.plan}, status=TRIALING, trialEndsAt=${trialEndsAt.toISOString()} (+${opts.days} days)`,
  );

  if (opts.dryRun) {
    console.log('[dry-run] No database changes were written.');
    process.exit(0);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const before = user.subscription
      ? {
          plan: user.subscription.plan,
          status: user.subscription.status,
          trialEndsAt: user.subscription.trialEndsAt?.toISOString() ?? null,
        }
      : null;

    const sub = await tx.subscription.upsert({
      where: { ownerId: user.id },
      update: {
        plan: opts.plan,
        status: 'TRIALING',
        trialEndsAt,
        cancelAtPeriodEnd: false,
      },
      create: {
        ownerId: user.id,
        plan: opts.plan,
        status: 'TRIALING',
        trialEndsAt,
      },
    });

    await tx.auditLog.create({
      data: {
        ownerId: user.id,
        actorUserId: null,
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        action: 'ACTIVATE',
        beforeSnapshot: before ?? undefined,
        afterSnapshot: {
          plan: sub.plan,
          status: sub.status,
          trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
        },
        reason: `Early-access pilot grant (${opts.plan}, ${opts.days} days via CLI)`,
      },
    });

    return sub;
  });

  console.log(
    `Success! Pilot granted: subscription=${updated.id}, plan=${updated.plan}, trialEndsAt=${updated.trialEndsAt?.toISOString()}`,
  );
} catch (error) {
  console.error(
    'Failed to grant pilot subscription:',
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
