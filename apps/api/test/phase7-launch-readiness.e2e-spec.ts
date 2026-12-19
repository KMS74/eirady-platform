import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  AuthErrorCode,
  BillingInterval,
  PlanCode,
  PropertyType,
} from '@pms/shared';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureNestApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { AccountService } from '../src/modules/account/account.service';
import { BillingService } from '../src/modules/billing/billing.service';
import { MockMailTransport } from '../src/modules/mail/transports/mock-mail.transport';

function extractCookie(
  setCookieHeader: string[] | string | undefined,
  name: string,
): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const prefix = `${name}=`;
  for (const item of list) {
    if (item.startsWith(prefix)) {
      return item.split(';')[0]!.slice(prefix.length);
    }
  }
  throw new Error(`${name} cookie not found`);
}

function extractUrlToken(text: string, route: string): string {
  const regex = new RegExp(`${route}\\?token=([^\\s"'<>]+)`);
  const match = text.match(regex);
  if (!match?.[1]) {
    throw new Error(`Token for ${route} not found in mock email`);
  }
  return decodeURIComponent(match[1]);
}

describe('Phase 7 Launch Readiness — Recovery, Lifecycle Emails, Export/Deletion, Onboarding & Health (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mockMail: MockMailTransport;
  let billingService: BillingService;
  let accountService: AccountService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.BILLING_PROVIDER = 'mock';
    process.env.MAIL_PROVIDER = 'mock';
    process.env.DATABASE_URL =
      process.env.TEST_DATABASE_URL ??
      'postgresql://pms_user:pms_dev_password@localhost:5433/pms_test?schema=public';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureNestApp(app, { enableSwagger: false });
    await app.init();

    prisma = app.get(PrismaService);
    mockMail = app.get(MockMailTransport);
    billingService = app.get(BillingService);
    accountService = app.get(AccountService);
    mockMail.clearOutbox();
    await cleanDatabase(prisma);
  });

  afterAll(async () => {
    if (prisma) {
      await cleanDatabase(prisma);
    }
    if (app) {
      await app.close();
    }
  });

  async function cleanDatabase(db: PrismaService): Promise<void> {
    await db.emailDispatch.deleteMany();
    await db.passwordResetToken.deleteMany();
    await db.emailVerificationToken.deleteMany();
    await db.billingWebhookEvent.deleteMany();
    await db.billingInvoice.deleteMany();
    await db.subscription.deleteMany();
    await db.auditLog.deleteMany();
    await db.notification.deleteMany();
    await db.paymentAllocation.deleteMany();
    await db.payment.deleteMany();
    await db.depositTransaction.deleteMany();
    await db.rentSchedule.deleteMany();
    await db.rentAmendment.deleteMany();
    await db.expense.deleteMany();
    await db.lease.deleteMany();
    await db.attachment.deleteMany();
    await db.unit.deleteMany();
    await db.tenant.deleteMany();
    await db.property.deleteMany();
    await db.refreshToken.deleteMany();
    await db.user.deleteMany();
  }

  async function registerAndVerifyUser(email: string, password: string) {
    mockMail.clearOutbox();
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Phase7 Landlord',
        email,
        password,
        preferredLanguage: 'en',
      })
      .expect(201);

    const outbox = mockMail.getOutbox();
    const verifyMsg = outbox.find((m) => m.to === email);
    expect(verifyMsg).toBeDefined();
    const token = extractUrlToken(verifyMsg!.text, '/verify-email');

    const verifyRes = await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(200);

    return {
      userId: verifyRes.body.user.id as string,
      accessToken: extractCookie(
        verifyRes.headers['set-cookie'],
        'pms_access_token',
      ),
      refreshToken: extractCookie(
        verifyRes.headers['set-cookie'],
        'pms_refresh_token',
      ),
    };
  }

  it('7.1 password recovery resets password, revokes all old sessions, and PATCH /users/me/password keeps current session', async () => {
    const email = 'p7-recovery@eirady.eg';
    const initialPassword = 'Password#2026';
    const sessionA = await registerAndVerifyUser(email, initialPassword);

    mockMail.clearOutbox();
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email })
      .expect(202);

    const resetEmail = mockMail.getOutbox().find((m) => m.to === email);
    expect(resetEmail).toBeDefined();
    const resetToken = extractUrlToken(resetEmail!.text, '/reset-password');

    const newPassword = 'ResetPassword#2026';
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword })
      .expect(200);

    // Old refresh token must be rejected after reset
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`pms_refresh_token=${sessionA.refreshToken}`])
      .expect(401);

    // Reusing reset token must fail
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: 'AnotherPassword#2026' })
      .expect(400);

    // Login with two sessions (Device 1 & Device 2)
    const login1 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: newPassword })
      .expect(200);
    const access1 = extractCookie(
      login1.headers['set-cookie'],
      'pms_access_token',
    );
    const refresh1 = extractCookie(
      login1.headers['set-cookie'],
      'pms_refresh_token',
    );

    const login2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: newPassword })
      .expect(200);
    const refresh2 = extractCookie(
      login2.headers['set-cookie'],
      'pms_refresh_token',
    );

    // Device 1 changes password -> Device 1 session stays valid, Device 2 revoked
    await request(app.getHttpServer())
      .patch('/api/v1/users/me/password')
      .set('Cookie', [
        `pms_access_token=${access1}`,
        `pms_refresh_token=${refresh1}`,
      ])
      .send({
        currentPassword: newPassword,
        newPassword: 'UpdatedPassword#2026',
      })
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`pms_refresh_token=${refresh1}`])
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`pms_refresh_token=${refresh2}`])
      .expect(401);
  });

  it('7.2 lifecycle cron sends trial-ending email once (deduped) and paid checkout sends payment receipt email', async () => {
    const email = 'p7-lifecycle@eirady.eg';
    const user = await registerAndVerifyUser(email, 'Password#2026');

    // Move trialEndsAt to 3 days from now
    const now = new Date();
    const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000 - 60_000);
    await prisma.subscription.update({
      where: { ownerId: user.userId },
      data: { trialEndsAt: inThreeDays },
    });

    mockMail.clearOutbox();
    await billingService.runDailyLifecycle(now);
    await billingService.runDailyLifecycle(now); // second run must be deduped

    const trialEmails = mockMail
      .getOutbox()
      .filter((m) => m.to === email && m.subject.toLowerCase().includes('trial'));
    expect(trialEmails).toHaveLength(1);

    // Complete a mock checkout -> must emit a PAYMENT_RECEIPT email
    mockMail.clearOutbox();
    const checkoutRes = await request(app.getHttpServer())
      .post('/api/v1/billing/checkout')
      .set('Cookie', [`pms_access_token=${user.accessToken}`])
      .send({
        plan: PlanCode.STARTER,
        interval: BillingInterval.MONTHLY,
      })
      .expect(201);

    const paidInvoiceId = checkoutRes.body.invoice.id as string;
    await request(app.getHttpServer())
      .post('/api/v1/billing/mock/complete')
      .set('Cookie', [`pms_access_token=${user.accessToken}`])
      .send({
        invoiceId: paidInvoiceId,
        success: true,
      })
      .expect(200);

    const receiptEmails = mockMail
      .getOutbox()
      .filter(
        (m) => m.to === email && m.subject.toLowerCase().includes('receipt'),
      );
    expect(receiptEmails).toHaveLength(1);
    expect(receiptEmails[0]!.html).toContain(
      `/billing/invoices/${paidInvoiceId}`,
    );
  });

  it('7.3 & 7.4 ZIP export isolates tenant data, deletion locks writes with 423, cancel restores, hard-delete anonymizes invoices, and onboarding tracks progress', async () => {
    const emailA = 'p7-owner-a@eirady.eg';
    const emailB = 'p7-owner-b@eirady.eg';
    const ownerA = await registerAndVerifyUser(emailA, 'Password#2026');
    const ownerB = await registerAndVerifyUser(emailB, 'Password#2026');

    // Owner A creates a property & checks onboarding progress
    const ownerAPropertyRes = await request(app.getHttpServer())
      .post('/api/v1/properties')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .send({
        name: 'OwnerA Maadi Tower',
        propertyType: PropertyType.RESIDENTIAL_BUILDING,
        address: '9 Road 9',
        city: 'Cairo',
      })
      .expect(201);
    const ownerAPropertyId = ownerAPropertyRes.body.id as string;

    await request(app.getHttpServer())
      .post('/api/v1/properties')
      .set('Cookie', [`pms_access_token=${ownerB.accessToken}`])
      .send({
        name: 'OwnerB Secret Building',
        propertyType: PropertyType.RESIDENTIAL_BUILDING,
        address: '10 Zamalek St',
        city: 'Cairo',
      })
      .expect(201);

    const onboardingRes = await request(app.getHttpServer())
      .get('/api/v1/users/me/onboarding')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);
    expect(onboardingRes.body.completedCount).toBe(2); // verify_email + add_property
    expect(onboardingRes.body.dismissed).toBe(false);

    // Archiving the only property removes add_property completion; restoring re-enables it
    await request(app.getHttpServer())
      .post(`/api/v1/properties/${ownerAPropertyId}/archive`)
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);

    const onboardingAfterArchiveRes = await request(app.getHttpServer())
      .get('/api/v1/users/me/onboarding')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);
    expect(onboardingAfterArchiveRes.body.completedCount).toBe(1); // verify_email only

    await request(app.getHttpServer())
      .post(`/api/v1/properties/${ownerAPropertyId}/restore`)
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);

    const onboardingAfterRestoreRes = await request(app.getHttpServer())
      .get('/api/v1/users/me/onboarding')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);
    expect(onboardingAfterRestoreRes.body.completedCount).toBe(2); // verify_email + add_property

    const dismissRes = await request(app.getHttpServer())
      .post('/api/v1/users/me/onboarding/dismiss')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);
    expect(dismissRes.body.dismissed).toBe(true);

    // Owner A pays an invoice so we can verify anonymization upon hard-delete
    const checkout = await request(app.getHttpServer())
      .post('/api/v1/billing/checkout')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .send({ plan: PlanCode.STARTER, interval: BillingInterval.MONTHLY })
      .expect(201);
    const invoiceId = checkout.body.invoice.id as string;

    // Export ZIP for Owner A
    const exportRes = await request(app.getHttpServer())
      .get('/api/v1/account/export')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(exportRes.headers['content-type']).toContain('application/zip');
    const zipBuffer = exportRes.body as Buffer;
    // PK\x03\x04 ZIP magic header
    expect(zipBuffer.subarray(0, 2).toString('utf8')).toBe('PK');
    expect(zipBuffer.toString('utf8')).not.toContain('OwnerB Secret Building');

    // Schedule deletion -> writes return 423 Locked
    await request(app.getHttpServer())
      .post('/api/v1/account/deletion')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .send({ currentPassword: 'Password#2026', confirmation: 'DELETE' })
      .expect(200);

    const lockedRes = await request(app.getHttpServer())
      .post('/api/v1/properties')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .send({
        name: 'Blocked While Deleting',
        propertyType: PropertyType.APARTMENT,
        address: '1 St',
        city: 'Cairo',
      })
      .expect(423);
    expect(lockedRes.body.code).toBe(AuthErrorCode.ACCOUNT_PENDING_DELETION);

    // Cancel deletion -> writes work again
    await request(app.getHttpServer())
      .post('/api/v1/account/deletion/cancel')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .expect(200);

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .send({ businessName: 'Restored Office' })
      .expect(200);

    // Re-schedule & time-travel hard deletion -> user removed, invoice preserved & anonymized
    await request(app.getHttpServer())
      .post('/api/v1/account/deletion')
      .set('Cookie', [`pms_access_token=${ownerA.accessToken}`])
      .send({ currentPassword: 'Password#2026', confirmation: 'DELETE' })
      .expect(200);

    const futureDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
    const delResult = await accountService.processScheduledDeletions(futureDate);
    expect(delResult.deletedUsersCount).toBe(1);
    expect(delResult.anonymizedInvoicesCount).toBeGreaterThanOrEqual(1);

    const deletedUser = await prisma.user.findUnique({
      where: { id: ownerA.userId },
    });
    expect(deletedUser).toBeNull();

    const retainedInvoice = await prisma.billingInvoice.findUnique({
      where: { id: invoiceId },
    });
    expect(retainedInvoice).not.toBeNull();
    expect(retainedInvoice!.ownerId).toBeNull();
    expect(retainedInvoice!.customerName).toBe('[Deleted User]');
    expect(retainedInvoice!.customerEmail).toBeNull();
  });

  it('7.5 health probes /health/live and /health/ready return 200', async () => {
    const liveRes = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);
    expect(liveRes.body.status).toBe('ok');

    const readyRes = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200);
    expect(readyRes.body.status).toBe('ok');
    expect(readyRes.body.checks.database).toBe('ok');
  });
});
