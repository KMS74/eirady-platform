import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  BillingErrorCode,
  BillingInterval,
  BillingInvoiceStatus,
  PlanCode,
  SubscriptionStatus,
} from '@pms/shared';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureNestApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { MockBillingProvider } from '../src/modules/billing/providers/mock.provider';
import { MockMailTransport } from '../src/modules/mail/transports/mock-mail.transport';

function extractAccessToken(
  setCookieHeader: string[] | string | undefined,
): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  for (const item of list) {
    if (item.startsWith('pms_access_token=')) {
      return item.split(';')[0]!.slice('pms_access_token='.length);
    }
  }
  throw new Error('pms_access_token cookie not found');
}

function extractVerificationToken(text: string): string {
  const match = text.match(/\/verify-email\?token=([^\s"'<>]+)/);
  if (!match?.[1]) {
    throw new Error('Verification token URL not found in mock email');
  }
  return decodeURIComponent(match[1]);
}

describe('Phase 6 SaaS Monetization — Subscriptions, Entitlements, Paymob HMAC Webhooks & IDOR (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mockProvider: MockBillingProvider;
  let mockMail: MockMailTransport;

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
    mockProvider = app.get(MockBillingProvider);
    mockMail = app.get(MockMailTransport);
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
    await db.emailVerificationToken.deleteMany();
    await db.refreshToken.deleteMany();
    await db.user.deleteMany();
  }

  async function registerAndVerifyToken(
    server: App,
    payload: {
      fullName: string;
      email: string;
      phone?: string;
      password: string;
    },
  ): Promise<string> {
    await request(server)
      .post('/api/v1/auth/register')
      .send(payload)
      .expect(201);
    const mail = mockMail.findLatestByRecipient(payload.email);
    if (!mail) {
      throw new Error(`Verification email not found for ${payload.email}`);
    }
    const verifyRes = await request(server)
      .post('/api/v1/auth/verify-email')
      .send({ token: extractVerificationToken(mail.text) })
      .expect(200);
    return extractAccessToken(verifyRes.headers['set-cookie']);
  }

  it('enforces 14-day Pro trials, soft Free downgrades, HTTP 402 limits, signed HMAC webhooks, idempotency, proration, and owner isolation', async () => {
    const server = app.getHttpServer();

    // 1. Public plan catalog requires no auth
    const catalogRes = await request(server)
      .get('/api/v1/billing/plans')
      .expect(200);
    expect(catalogRes.body.currency).toBe('EGP');
    expect(catalogRes.body.trialDays).toBe(14);
    expect(catalogRes.body.plans).toHaveLength(4);

    // 2. Register & verify Owner A & Owner B -> receive 14-day PRO trial automatically
    const tokenA = await registerAndVerifyToken(server, {
      fullName: 'م. كريم شعبان',
      email: 'billing.owner.a@example.eg',
      phone: '+201011112222',
      password: 'Password#2026',
    });

    const tokenB = await registerAndVerifyToken(server, {
      fullName: 'Other Landlord',
      email: 'billing.owner.b@example.eg',
      phone: '+201033334444',
      password: 'Password#2026',
    });

    // Set Business Name on Owner A for receipt branding verification
    const profileRes = await request(server)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ businessName: 'مكتب شعبان لإدارة العقارات' })
      .expect(200);
    expect(profileRes.body.businessName).toBe('مكتب شعبان لإدارة العقارات');

    const trialEnt = await request(server)
      .get('/api/v1/billing/entitlements')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(trialEnt.body.effectivePlan).toBe(PlanCode.PRO);
    expect(trialEnt.body.status).toBe(SubscriptionStatus.TRIALING);
    expect(trialEnt.body.features.reportsExport).toBe(true);
    expect(trialEnt.body.features.receiptBranding).toBe(true);

    // 3. Create 1 property, 3 units, 1 tenant, 1 active lease, and 1 payment during trial
    const propRes = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'عمارة المعادي',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '10 شارع 9',
        city: 'القاهرة',
      })
      .expect(201);
    const propertyId = propRes.body.id as string;

    let firstUnitId = '';
    for (const num of ['101', '102', '103']) {
      const uRes = await request(server)
        .post('/api/v1/units')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          propertyId,
          unitNumber: num,
          unitType: 'APARTMENT',
        })
        .expect(201);
      if (!firstUnitId) firstUnitId = uRes.body.id as string;
    }

    const tenantRes = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'محمود عادل',
        phone: '01099887766',
      })
      .expect(201);

    const leaseRes = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId,
        unitId: firstUnitId,
        tenantId: tenantRes.body.id,
        startDate: '2026-12-01',
        endDate: '2027-11-30',
        monthlyRent: 10000,
        dueDay: 5,
        securityDeposit: 20000,
        status: 'ACTIVE',
      })
      .expect(201);
    const leaseId = leaseRes.body.id as string;

    const payment1 = await request(server)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        leaseId,
        amount: 10000,
        paymentDate: '2026-12-05',
        paymentMethod: 'INSTAPAY',
      })
      .expect(201);

    // While on PRO trial -> custom receipt branding active
    expect(payment1.body.landlordBusinessName).toBe(
      'مكتب شعبان لإدارة العقارات',
    );
    expect(payment1.body.showPoweredByBranding).toBe(false);

    // 4. Expire trial -> moves to FREE baseline
    await request(server)
      .post('/api/v1/billing/mock/simulate-expiry')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const freeEnt = await request(server)
      .get('/api/v1/billing/entitlements')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(freeEnt.body.effectivePlan).toBe(PlanCode.FREE);
    expect(freeEnt.body.usage.units).toBe(3);

    // 4th unit blocked with HTTP 402
    const blockedUnit = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId,
        unitNumber: '104',
        unitType: 'APARTMENT',
      })
      .expect(402);
    expect(blockedUnit.body.code).toBe(BillingErrorCode.PLAN_LIMIT_REACHED);
    expect(blockedUnit.body.entitlement).toMatchObject({
      resource: 'units',
      limit: 3,
      current: 3,
      currentPlan: PlanCode.FREE,
      requiredPlan: PlanCode.STARTER,
    });

    // 2nd property blocked with HTTP 402
    const blockedProp = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'عمارة ثانية',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '15 شارع التحرير',
        city: 'الجيزة',
      })
      .expect(402);
    expect(blockedProp.body.code).toBe(BillingErrorCode.PLAN_LIMIT_REACHED);
    expect(blockedProp.body.entitlement.resource).toBe('properties');

    // Excel export blocked with HTTP 402
    const blockedExport = await request(server)
      .get('/api/v1/reports/rent-collection/export?format=xlsx')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(402);
    expect(blockedExport.body.code).toBe(BillingErrorCode.FEATURE_NOT_IN_PLAN);
    expect(blockedExport.body.entitlement.feature).toBe('reportsExport');

    // Advanced report blocked with 402, while basic report remains accessible (200)
    await request(server)
      .get('/api/v1/reports/property-profitability')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(402);
    await request(server)
      .get('/api/v1/reports/rent-collection')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    // SOFT DOWNGRADE GUARANTEE: Recording payment & expense on existing lease STILL succeeds (201)
    const paymentOnFree = await request(server)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        leaseId,
        amount: 5000,
        paymentDate: '2026-12-15',
        paymentMethod: 'CASH',
      })
      .expect(201);
    expect(paymentOnFree.body.landlordBusinessName).toBeNull();
    expect(paymentOnFree.body.showPoweredByBranding).toBe(true);

    await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId,
        amount: 450,
        category: 'MAINTENANCE',
        description: 'إصلاح موتور المياه',
        expenseDate: '2026-12-16',
        paymentMethod: 'CASH',
      })
      .expect(201);

    // 5. Checkout STARTER MONTHLY (149.00 EGP) + Webhook Security & Idempotency
    const checkoutStarter = await request(server)
      .post('/api/v1/billing/checkout')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        plan: PlanCode.STARTER,
        interval: BillingInterval.MONTHLY,
      })
      .expect(201);

    const starterInvoiceId = checkoutStarter.body.invoice.id as string;
    const starterProviderOrderId = checkoutStarter.body.invoice
      .providerOrderId as string;
    expect(checkoutStarter.body.invoice.amount).toBe('149.00');
    expect(checkoutStarter.body.invoice.status).toBe(
      BillingInvoiceStatus.PENDING,
    );

    // 5a. Invalid HMAC rejected with 401
    const validSigned = mockProvider.buildSignedMockWebhook({
      invoiceId: starterInvoiceId,
      providerOrderId: starterProviderOrderId,
      amountCents: 14900,
      currency: 'EGP',
      success: true,
      txnId: '777000111',
      methodType: 'wallet',
    });

    await request(server)
      .post('/api/v1/billing/webhooks/paymob?hmac=deadbeef')
      .send(validSigned.body)
      .expect(401);

    // 5b. Valid HMAC but mismatched amount rejected with 400
    const mismatchedAmountSigned = mockProvider.buildSignedMockWebhook({
      invoiceId: starterInvoiceId,
      providerOrderId: starterProviderOrderId,
      amountCents: 1000, // 10 EGP instead of 149 EGP
      currency: 'EGP',
      success: true,
      txnId: '777000222',
    });

    await request(server)
      .post(
        `/api/v1/billing/webhooks/paymob?hmac=${mismatchedAmountSigned.hmac}`,
      )
      .send(mismatchedAmountSigned.body)
      .expect(400);

    // 5c. Authentic webhook settles invoice and activates STARTER
    const settleRes = await request(server)
      .post(`/api/v1/billing/webhooks/paymob?hmac=${validSigned.hmac}`)
      .send(validSigned.body)
      .expect(200);
    expect(settleRes.body.status).toBe('PAID');

    const activeSub1 = await request(server)
      .get('/api/v1/billing/subscription')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(activeSub1.body.status).toBe(SubscriptionStatus.ACTIVE);
    expect(activeSub1.body.effectivePlan).toBe(PlanCode.STARTER);
    const periodEndAfterFirstSettle = activeSub1.body.currentPeriodEnd as string;
    expect(periodEndAfterFirstSettle).toBeTruthy();

    // 5d. Replayed identical webhook is idempotent -> does NOT double-extend periodEnd
    const replayRes = await request(server)
      .post(`/api/v1/billing/webhooks/paymob?hmac=${validSigned.hmac}`)
      .send(validSigned.body)
      .expect(200);
    expect(replayRes.body.duplicate).toBe(true);

    const activeSubAfterReplay = await request(server)
      .get('/api/v1/billing/subscription')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(activeSubAfterReplay.body.currentPeriodEnd).toBe(
      periodEndAfterFirstSettle,
    );

    // 4th unit & Excel export now succeed on STARTER!
    await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId,
        unitNumber: '104',
        unitType: 'APARTMENT',
      })
      .expect(201);

    const exportOk = await request(server)
      .get('/api/v1/reports/rent-collection/export?format=xlsx')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(exportOk.headers['content-type']).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    // 6. Mid-cycle upgrade quote from STARTER -> PRO applies prorated credit
    const upgradePro = await request(server)
      .post('/api/v1/billing/checkout')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
      })
      .expect(201);
    expect(upgradePro.body.invoice.listPrice).toBe('349.00');
    expect(Number(upgradePro.body.invoice.creditApplied)).toBeGreaterThan(0);
    expect(Number(upgradePro.body.invoice.amount)).toBeLessThan(349);

    // 7. Cancel at period end (retains access) & Resume
    const canceledSub = await request(server)
      .post('/api/v1/billing/cancel')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(canceledSub.body.status).toBe(SubscriptionStatus.CANCELED);
    expect(canceledSub.body.cancelAtPeriodEnd).toBe(true);
    expect(canceledSub.body.effectivePlan).toBe(PlanCode.STARTER);

    const resumedSub = await request(server)
      .post('/api/v1/billing/resume')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(resumedSub.body.status).toBe(SubscriptionStatus.ACTIVE);
    expect(resumedSub.body.cancelAtPeriodEnd).toBe(false);

    // 8. Strict IDOR Isolation: Owner B cannot read Owner A's billing invoices
    await request(server)
      .get(`/api/v1/billing/invoices/${starterInvoiceId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
  });

  it('handles multi-property downgrade downsizing, draft lease activation gating, active lease extensions, and safe attachment cleanup', async () => {
    const server = app.getHttpServer();

    const token = await registerAndVerifyToken(server, {
      fullName: 'Multi Property Landlord',
      email: 'multiprops.downgrade@example.eg',
      phone: '+201055556666',
      password: 'Password#2026',
    });

    // Create 2 properties (1 unit each -> 2 properties, 2 units total) + 1 tenant + 1 active lease + 1 draft lease during Pro trial
    const prop1 = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Property One',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '1 Nile St',
        city: 'Cairo',
      })
      .expect(201);
    const prop1Id = prop1.body.id as string;

    const prop2 = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Property Two',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '2 Nile St',
        city: 'Giza',
      })
      .expect(201);
    const prop2Id = prop2.body.id as string;

    const unit1 = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: prop1Id, unitNumber: 'A1', unitType: 'APARTMENT' })
      .expect(201);
    const unit1Id = unit1.body.id as string;

    const unit2 = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: prop2Id, unitNumber: 'B1', unitType: 'APARTMENT' })
      .expect(201);
    const unit2Id = unit2.body.id as string;

    const tenant = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Tenant Multi', phone: '01088887777' })
      .expect(201);
    const tenantId = tenant.body.id as string;

    const validPdf = Buffer.from(
      '%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF',
      'ascii',
    );
    const activeAttachment = await request(server)
      .post('/api/v1/attachments/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('entityType', 'LEASE')
      .attach('file', validPdf, 'active-contract.pdf')
      .expect(201);
    const draftAttachment = await request(server)
      .post('/api/v1/attachments/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('entityType', 'LEASE')
      .attach('file', validPdf, 'draft-contract.pdf')
      .expect(201);

    const activeLease = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        propertyId: prop1Id,
        unitId: unit1Id,
        tenantId,
        startDate: '2026-12-01',
        endDate: '2027-05-31',
        monthlyRent: 8000,
        dueDay: 1,
        contractAttachmentId: activeAttachment.body.id,
        status: 'ACTIVE',
      })
      .expect(201);

    const draftLease = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        propertyId: prop2Id,
        unitId: unit2Id,
        tenantId,
        startDate: '2027-01-01',
        endDate: '2027-12-31',
        monthlyRent: 9000,
        dueDay: 5,
        contractAttachmentId: draftAttachment.body.id,
        status: 'DRAFT',
      })
      .expect(201);

    // Simulate expiry -> Free tier (1 property / 3 units)
    await request(server)
      .post('/api/v1/billing/mock/simulate-expiry')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const overEnt = await request(server)
      .get('/api/v1/billing/entitlements')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(overEnt.body.usage.properties).toBe(2);
    expect(overEnt.body.usage.units).toBe(2);
    expect(overEnt.body.isOverPropertyLimit).toBe(true);
    expect(overEnt.body.isOverUnitLimit).toBe(false);
    expect(overEnt.body.isOverAnyLimit).toBe(true);

    // Cannot create unit on Property 1 because active properties=2 > 1 (checked before unit cap)
    const unitBlocked = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: prop1Id, unitNumber: 'A2', unitType: 'APARTMENT' })
      .expect(402);
    expect(unitBlocked.body.entitlement.resource).toBe('properties');

    // Cannot activate pre-existing DRAFT lease on Property 2 while over property cap (402)
    const activateBlocked = await request(server)
      .post(`/api/v1/leases/${draftLease.body.id}/activate`)
      .set('Authorization', `Bearer ${token}`)
      .expect(402);
    expect(activateBlocked.body.entitlement.resource).toBe('properties');

    // Existing active lease endDate extension STILL works (lenient soft downgrade for existing tenant)
    const extendedLease = await request(server)
      .patch(`/api/v1/leases/${activeLease.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        endDate: '2027-07-31',
        reason: 'تمديد مدة المستأجر الحالي شهرين',
      })
      .expect(200);
    expect(extendedLease.body.endDate).toBe('2027-07-31');

    // Cannot delete active lease attachment (409), CAN delete draft lease attachment (200)
    await request(server)
      .delete(`/api/v1/attachments/${activeAttachment.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);

    const deletedDraftAtt = await request(server)
      .delete(`/api/v1/attachments/${draftAttachment.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(deletedDraftAtt.body.deleted).toBe(true);
    expect(deletedDraftAtt.body.freedBytes).toBeGreaterThan(0);

    // Downsize by archiving Property Two (has no active leases) -> units in Property Two excluded from active quota!
    await request(server)
      .post(`/api/v1/properties/${prop2Id}/archive`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const fitEnt = await request(server)
      .get('/api/v1/billing/entitlements')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(fitEnt.body.usage.properties).toBe(1);
    expect(fitEnt.body.usage.units).toBe(1);
    expect(fitEnt.body.isOverAnyLimit).toBe(false);

    // Creating a unit on Property One now succeeds under Free (2/3 units, 1/1 property)
    const unitA2 = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: prop1Id, unitNumber: 'A2', unitType: 'APARTMENT' })
      .expect(201);

    // Creating a new lease on A2 now succeeds!
    await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        propertyId: prop1Id,
        unitId: unitA2.body.id,
        tenantId,
        startDate: '2026-12-10',
        endDate: '2027-12-09',
        monthlyRent: 8500,
        dueDay: 10,
        status: 'ACTIVE',
      })
      .expect(201);

    // Cannot create an active unit inside archived Property Two (409)
    await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: prop2Id, unitNumber: 'B2', unitType: 'APARTMENT' })
      .expect(409);

    // Cannot restore Property Two on Free because Property One already uses 1/1 property cap (402)
    await request(server)
      .post(`/api/v1/properties/${prop2Id}/restore`)
      .set('Authorization', `Bearer ${token}`)
      .expect(402);
  });
});
