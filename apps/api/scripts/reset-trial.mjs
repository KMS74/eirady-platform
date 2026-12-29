import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const envCandidates = [
  resolve(process.cwd(), '.env'),
  resolve(scriptDir, '..', '.env'),
  resolve(scriptDir, '..', '..', '..', '.env'),
];

if (!process.env.DATABASE_URL && typeof process.loadEnvFile === 'function') {
  for (const envPath of envCandidates) {
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath);
      if (process.env.DATABASE_URL) {
        break;
      }
    }
  }
}

const VALID_PLANS = new Set(['STARTER', 'PRO', 'BUSINESS']);
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const TRIAL_NOTIFICATION_TYPES = [
  'SUBSCRIPTION_TRIAL_ENDING',
  'SUBSCRIPTION_TRIAL_EXPIRED',
];
const TRIAL_EMAIL_KINDS = [
  'TRIAL_ENDING_3D',
  'TRIAL_ENDING_1D',
  'TRIAL_ENDED',
];

function resolveDefaultTrialDays() {
  const override = Number(process.env.TRIAL_DAYS_OVERRIDE);
  if (Number.isInteger(override) && override >= 1 && override <= 365) {
    return override;
  }
  return 14;
}

function printUsage() {
  const defaultDays = resolveDefaultTrialDays();
  console.log(
    [
      'Reset a user account subscription back to a fresh trial experience.',
      '',
      'Usage:',
      '  pnpm billing:reset-trial -- --email landlord@example.com [options]',
      '  pnpm --filter @eirady/api billing:reset-trial -- --email landlord@example.com [options]',
      '',
      'Target (provide one):',
      '  --email <email>       Landlord account email',
      '  --user-id <uuid>      Landlord account UUID',
      '',
      'Options:',
      '  --plan <plan>         STARTER | PRO | BUSINESS (default: PRO)',
      `  --days <n>            Trial length in days from now, 1-365 (default: ${defaultDays})`,
      '  --reset-onboarding    Also clear onboardingDismissedAt so the onboarding card shows again',
      '  --clear-invoices      Delete all billing invoices for this user instead of only expiring PENDING ones',
      '  --keep-trial-history  Keep prior trial lifecycle notifications and email dispatch dedupe records',
      '  --dry-run             Preview changes without writing to the database',
      '  -h, --help            Show this help message',
    ].join('\n'),
  );
}

function parseArgs(argv) {
  const args = {
    email: '',
    userId: '',
    plan: 'PRO',
    days: resolveDefaultTrialDays(),
    resetOnboarding: false,
    clearInvoices: false,
    keepTrialHistory: false,
    dryRun: false,
  };

  const readValue = (flag, currentIndex, inlineValue) => {
    if (inlineValue !== undefined) {
      return { value: inlineValue, nextIndex: currentIndex };
    }
    const next = argv[currentIndex + 1];
    if (next === undefined || next.startsWith('-')) {
      console.error(`Error: ${flag} requires a value.`);
      printUsage();
      process.exit(1);
    }
    return { value: next, nextIndex: currentIndex + 1 };
  };

  for (let i = 0; i < argv.length; i += 1) {
    const rawToken = argv[i];
    if (rawToken === '--') {
      continue;
    }

    const eqIndex = rawToken.indexOf('=');
    const flag = eqIndex >= 0 ? rawToken.slice(0, eqIndex) : rawToken;
    const inlineValue = eqIndex >= 0 ? rawToken.slice(eqIndex + 1) : undefined;

    if (flag === '--email') {
      const { value, nextIndex } = readValue(flag, i, inlineValue);
      args.email = value.trim().toLowerCase();
      i = nextIndex;
    } else if (flag === '--user-id') {
      const { value, nextIndex } = readValue(flag, i, inlineValue);
      args.userId = value.trim();
      i = nextIndex;
    } else if (flag === '--plan') {
      const { value, nextIndex } = readValue(flag, i, inlineValue);
      args.plan = value.trim().toUpperCase();
      i = nextIndex;
    } else if (flag === '--days') {
      const { value, nextIndex } = readValue(flag, i, inlineValue);
      args.days = Number(value);
      i = nextIndex;
    } else if (flag === '--reset-onboarding') {
      args.resetOnboarding = true;
    } else if (flag === '--clear-invoices') {
      args.clearInvoices = true;
    } else if (flag === '--keep-trial-history') {
      args.keepTrialHistory = true;
    } else if (flag === '--dry-run') {
      args.dryRun = true;
    } else if (flag === '--help' || flag === '-h') {
      printUsage();
      process.exit(0);
    } else {
      console.error(`Error: Unknown argument "${rawToken}".`);
      printUsage();
      process.exit(1);
    }
  }

  return args;
}

const opts = parseArgs(process.argv.slice(2));

if (opts.email && opts.userId) {
  console.error('Error: Provide either --email or --user-id, not both.');
  printUsage();
  process.exit(1);
}

if (!opts.email && !opts.userId) {
  console.error('Error: Either --email or --user-id is required.');
  printUsage();
  process.exit(1);
}

if (opts.email && !opts.email.includes('@')) {
  console.error(`Error: "${opts.email}" is not a valid email address.`);
  process.exit(1);
}

if (opts.userId && !UUID_REGEX.test(opts.userId)) {
  console.error(`Error: "${opts.userId}" is not a valid UUID.`);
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
    where: opts.email ? { email: opts.email } : { id: opts.userId },
    include: { subscription: true },
  });

  if (!user) {
    console.error(
      opts.email
        ? `Error: No user found with email "${opts.email}".`
        : `Error: No user found with id "${opts.userId}".`,
    );
    process.exit(1);
  }

  const [
    pendingInvoicesCount,
    totalInvoicesCount,
    trialNotificationsCount,
    trialEmailDispatchesCount,
  ] = await Promise.all([
    prisma.billingInvoice.count({
      where: { ownerId: user.id, status: 'PENDING' },
    }),
    prisma.billingInvoice.count({
      where: { ownerId: user.id },
    }),
    prisma.notification.count({
      where: {
        ownerId: user.id,
        entityType: 'SUBSCRIPTION',
        type: { in: TRIAL_NOTIFICATION_TYPES },
      },
    }),
    prisma.emailDispatch.count({
      where: {
        ownerId: user.id,
        kind: { in: TRIAL_EMAIL_KINDS },
      },
    }),
  ]);

  const now = new Date();
  const trialEndsAt = new Date(
    now.getTime() + opts.days * 24 * 60 * 60 * 1000,
  );

  const sub = user.subscription;
  console.log(`Target user: ${user.fullName} <${user.email}> (id=${user.id})`);
  console.log(
    `Current subscription: plan=${sub?.plan ?? 'NONE'}, status=${sub?.status ?? 'NONE'}, interval=${sub?.interval ?? 'null'}, trialEndsAt=${sub?.trialEndsAt?.toISOString() ?? 'null'}, currentPeriodStart=${sub?.currentPeriodStart?.toISOString() ?? 'null'}, currentPeriodEnd=${sub?.currentPeriodEnd?.toISOString() ?? 'null'}, cancelAtPeriodEnd=${sub?.cancelAtPeriodEnd ?? false}`,
  );
  console.log(
    `Proposed trial reset: plan=${opts.plan}, status=TRIALING, interval=null, trialEndsAt=${trialEndsAt.toISOString()} (${opts.days} days from now), currentPeriodStart=null, currentPeriodEnd=null, cancelAtPeriodEnd=false`,
  );
  console.log(
    `Invoices: ${
      opts.clearInvoices
        ? `delete all ${totalInvoicesCount} invoice(s)`
        : `expire ${pendingInvoicesCount} PENDING invoice(s) (keep ${totalInvoicesCount - pendingInvoicesCount} historical invoice(s))`
    }`,
  );
  console.log(
    `Trial lifecycle history: ${
      opts.keepTrialHistory
        ? 'keep existing notifications & email dispatch records'
        : `clear ${trialNotificationsCount} trial notification(s) and ${trialEmailDispatchesCount} trial email dispatch record(s)`
    }`,
  );
  if (opts.resetOnboarding) {
    console.log(
      `Onboarding checklist: reset onboardingDismissedAt (currently ${user.onboardingDismissedAt?.toISOString() ?? 'null'})`,
    );
  }

  if (opts.dryRun) {
    console.log('[dry-run] No database changes were written.');
    process.exit(0);
  }

  const result = await prisma.$transaction(async (tx) => {
    const before = sub
      ? {
          plan: sub.plan,
          interval: sub.interval,
          status: sub.status,
          trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
          currentPeriodStart: sub.currentPeriodStart?.toISOString() ?? null,
          currentPeriodEnd: sub.currentPeriodEnd?.toISOString() ?? null,
          cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          providerRef: sub.providerRef,
        }
      : null;

    const updatedSub = await tx.subscription.upsert({
      where: { ownerId: user.id },
      update: {
        plan: opts.plan,
        interval: null,
        status: 'TRIALING',
        trialEndsAt,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        providerRef: null,
      },
      create: {
        ownerId: user.id,
        plan: opts.plan,
        interval: null,
        status: 'TRIALING',
        trialEndsAt,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      },
    });

    let expiredPendingCount = 0;
    let deletedInvoicesCount = 0;
    if (opts.clearInvoices) {
      const deleted = await tx.billingInvoice.deleteMany({
        where: { ownerId: user.id },
      });
      deletedInvoicesCount = deleted.count;
    } else {
      const expired = await tx.billingInvoice.updateMany({
        where: { ownerId: user.id, status: 'PENDING' },
        data: { status: 'EXPIRED', checkoutUrl: null },
      });
      expiredPendingCount = expired.count;
    }

    let clearedNotificationsCount = 0;
    let clearedEmailDispatchesCount = 0;
    if (!opts.keepTrialHistory) {
      const deletedNotifs = await tx.notification.deleteMany({
        where: {
          ownerId: user.id,
          entityType: 'SUBSCRIPTION',
          type: { in: TRIAL_NOTIFICATION_TYPES },
        },
      });
      clearedNotificationsCount = deletedNotifs.count;

      const deletedEmails = await tx.emailDispatch.deleteMany({
        where: {
          ownerId: user.id,
          kind: { in: TRIAL_EMAIL_KINDS },
        },
      });
      clearedEmailDispatchesCount = deletedEmails.count;
    }

    let onboardingReset = false;
    if (opts.resetOnboarding && user.onboardingDismissedAt !== null) {
      await tx.user.update({
        where: { id: user.id },
        data: { onboardingDismissedAt: null },
      });
      onboardingReset = true;
    }

    await tx.auditLog.create({
      data: {
        ownerId: user.id,
        actorUserId: null,
        entityType: 'SUBSCRIPTION',
        entityId: updatedSub.id,
        action: sub ? 'UPDATE' : 'ACTIVATE',
        beforeSnapshot: before ?? undefined,
        afterSnapshot: {
          plan: updatedSub.plan,
          interval: updatedSub.interval,
          status: updatedSub.status,
          trialEndsAt: updatedSub.trialEndsAt?.toISOString() ?? null,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
          expiredPendingInvoices: expiredPendingCount,
          deletedInvoices: deletedInvoicesCount,
          clearedTrialNotifications: clearedNotificationsCount,
          clearedTrialEmailDispatches: clearedEmailDispatchesCount,
          onboardingReset,
        },
        reason: `Subscription reset to ${opts.plan} trial (${opts.days} days via CLI)`,
      },
    });

    return {
      subscription: updatedSub,
      expiredPendingCount,
      deletedInvoicesCount,
      clearedNotificationsCount,
      clearedEmailDispatchesCount,
      onboardingReset,
    };
  });

  console.log(
    `Success! Trial reset for ${user.email}: subscription=${result.subscription.id}, plan=${result.subscription.plan}, status=${result.subscription.status}, trialEndsAt=${result.subscription.trialEndsAt?.toISOString()}`,
  );
  if (opts.clearInvoices) {
    console.log(`Deleted invoices: ${result.deletedInvoicesCount}`);
  } else if (result.expiredPendingCount > 0) {
    console.log(`Expired pending invoices: ${result.expiredPendingCount}`);
  }
  if (
    !opts.keepTrialHistory &&
    (result.clearedNotificationsCount > 0 ||
      result.clearedEmailDispatchesCount > 0)
  ) {
    console.log(
      `Cleared trial history: ${result.clearedNotificationsCount} notification(s), ${result.clearedEmailDispatchesCount} email dispatch(es)`,
    );
  }
  if (result.onboardingReset) {
    console.log('Onboarding checklist dismissal was reset.');
  }
} catch (error) {
  console.error(
    'Failed to reset user subscription to trial:',
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
