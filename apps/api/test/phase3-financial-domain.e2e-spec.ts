import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { type NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '@/app.module.js';
import { configureNestApp } from '@/app.setup.js';
import { getTodayIsoInTimezone } from '@/common/utils/date.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { MockMailTransport } from '@/modules/mail/transports/mock-mail.transport.js';
import { cleanDatabase } from './helpers/clean-database.js';

function extractAccessToken(
  setCookieHeader: string[] | string | undefined,
): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  for (const item of list) {
    if (item.startsWith('eirady_access_token=')) {
      return item.split(';')[0]!.slice('eirady_access_token='.length);
    }
  }
  throw new Error('eirady_access_token cookie not found');
}

function extractVerificationToken(text: string): string {
  const match = text.match(/\/verify-email\?token=([^\s"'<>]+)/);
  if (!match?.[1]) {
    throw new Error('Verification token URL not found in mock email');
  }
  return decodeURIComponent(match[1]);
}

describe('Phase 3 Financial Domain — Payments, Allocations, Concurrency, Reversals & Expenses (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mockMail: MockMailTransport;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MAIL_PROVIDER = 'mock';
    process.env.DATABASE_URL =
      process.env.TEST_DATABASE_URL ??
      'postgresql://eirady_user:eirady_dev_password@localhost:5433/eirady_test?schema=public';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestNodeApplication>(new NodeAdapter());
    configureNestApp(app, { enableSwagger: false });
    await app.init();

    prisma = app.get(PrismaService);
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

  async function registerAndVerifyOwner(
    server: App,
    payload: { fullName: string; email: string; password: string },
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
    return `Bearer ${extractAccessToken(verifyRes.headers['set-cookie'])}`;
  }

  it('enforces payment idempotency, FIFO & manual allocations, advance credit, payment & expense reversals, concurrent row-locking invariants, and cross-owner isolation', async () => {
    const server = app.getHttpServer();
    const todayIso = getTodayIsoInTimezone('Africa/Cairo');
    const yearMonth = todayIso.slice(0, 7);

    // 1. Register & verify Owner A & Owner B
    const authA = await registerAndVerifyOwner(server, {
      fullName: 'أحمد منصور',
      email: 'owner.phase3.a@example.com',
      password: 'StrongPassword#2026',
    });

    const authB = await registerAndVerifyOwner(server, {
      fullName: 'سارة الشافعي',
      email: 'owner.phase3.b@example.com',
      password: 'StrongPassword#2026',
    });

    // 2. Create 2 Properties, 2 Units, 1 Tenant, and 2 Active Leases
    const prop1 = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', authA)
      .send({
        name: 'عمارة المعادي',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: 'شارع 9',
        city: 'القاهرة',
      })
      .expect(201);
    const property1Id: string = prop1.body.id;

    const prop2 = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', authA)
      .send({
        name: 'برج مدينة نصر',
        propertyType: 'COMMERCIAL',
        address: 'عباس العقاد',
        city: 'القاهرة',
      })
      .expect(201);
    const property2Id: string = prop2.body.id;

    const unit1 = await request(server)
      .post('/api/v1/units')
      .set('Authorization', authA)
      .send({
        propertyId: property1Id,
        unitNumber: 'شقة 1',
        unitType: 'APARTMENT',
      })
      .expect(201);
    const unit1Id: string = unit1.body.id;

    const unit2 = await request(server)
      .post('/api/v1/units')
      .set('Authorization', authA)
      .send({
        propertyId: property2Id,
        unitNumber: 'مكتب 1',
        unitType: 'OFFICE',
      })
      .expect(201);
    const unit2Id: string = unit2.body.id;

    const tenant = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', authA)
      .send({
        fullName: 'محمد عبد الرحمن',
        phone: '01012345678',
      })
      .expect(201);
    const tenantId: string = tenant.body.id;

    // 3-month lease on unit1: 10,000 EGP/month (30,000 total)
    const lease1Res = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', authA)
      .send({
        propertyId: property1Id,
        unitId: unit1Id,
        tenantId,
        startDate: `${yearMonth}-01`,
        endDate: `${Number(yearMonth.slice(0, 4)) + 1}-02-28`,
        monthlyRent: 10000,
        dueDay: 5,
        status: 'ACTIVE',
      })
      .expect(201);
    const lease1Id: string = lease1Res.body.id;
    const lease1Schedules = lease1Res.body.rentSchedules as Array<{
      id: string;
      dueDate: string;
    }>;
    expect(lease1Schedules.length).toBeGreaterThanOrEqual(3);

    // 3. Record FIFO payment with idempotencyKey (14,000 EGP -> 10k to M1 + 4k partial to M2)
    const idemKey = 'idem-pay-001';
    const pay1 = await request(server)
      .post('/api/v1/payments')
      .set('Authorization', authA)
      .send({
        leaseId: lease1Id,
        amount: 14000,
        paymentDate: todayIso,
        paymentMethod: 'INSTAPAY',
        referenceNumber: 'IP-1001',
        idempotencyKey: idemKey,
        allocationStrategy: 'FIFO',
      })
      .expect(201);

    expect(pay1.body.amount).toBe('14000.00');
    expect(pay1.body.allocatedAmount).toBe('14000.00');
    expect(pay1.body.unallocatedAmount).toBe('0.00');
    expect(pay1.body.allocations).toHaveLength(2);
    expect(pay1.body.allocations[0].allocatedAmount).toBe('10000.00');
    expect(pay1.body.allocations[1].allocatedAmount).toBe('4000.00');

    // Retrying with same idempotencyKey returns identical payment without double-posting
    const pay1Retry = await request(server)
      .post('/api/v1/payments')
      .set('Authorization', authA)
      .send({
        leaseId: lease1Id,
        amount: 14000,
        paymentDate: todayIso,
        paymentMethod: 'INSTAPAY',
        idempotencyKey: idemKey,
      })
      .expect(201);
    expect(pay1Retry.body.id).toBe(pay1.body.id);

    // 4. Reverse pay1 -> restores balances & excludes from property collectedRentCurrentMonth
    const reversedPay1 = await request(server)
      .post(`/api/v1/payments/${pay1.body.id}/reverse`)
      .set('Authorization', authA)
      .send({ reason: 'تحويل مرتجع من البنك' })
      .expect(200);

    expect(reversedPay1.body.status).toBe('REVERSED');
    expect(reversedPay1.body.allocatedAmount).toBe('0.00');
    expect(reversedPay1.body.unallocatedAmount).toBe('0.00');

    const sched0AfterReverse = await request(server)
      .get(`/api/v1/rent-schedules/${lease1Schedules[0]!.id}`)
      .set('Authorization', authA)
      .expect(200);
    expect(sched0AfterReverse.body.outstandingAmount).toBe('10000.00');

    const propSummaryAfterReverse = await request(server)
      .get(`/api/v1/properties/${property1Id}`)
      .set('Authorization', authA)
      .expect(200);
    expect(
      propSummaryAfterReverse.body.financialSummary.collectedRentCurrentMonth,
    ).toBe('0.00');

    // 5. Manual allocation leaving unallocated lease credit, then follow-up credit allocation
    const manualPay = await request(server)
      .post('/api/v1/payments')
      .set('Authorization', authA)
      .send({
        leaseId: lease1Id,
        amount: 15000,
        paymentDate: todayIso,
        paymentMethod: 'BANK_TRANSFER',
        allocationStrategy: 'MANUAL',
        manualAllocations: [
          { rentScheduleId: lease1Schedules[0]!.id, amount: 10000 },
        ],
      })
      .expect(201);

    expect(manualPay.body.allocatedAmount).toBe('10000.00');
    expect(manualPay.body.unallocatedAmount).toBe('5000.00');

    // Apply remaining 5,000 lease credit via FIFO to Month 2
    const allocatedCredit = await request(server)
      .post(`/api/v1/payments/${manualPay.body.id}/allocate`)
      .set('Authorization', authA)
      .send({ allocationStrategy: 'FIFO' })
      .expect(200);

    expect(allocatedCredit.body.allocatedAmount).toBe('15000.00');
    expect(allocatedCredit.body.unallocatedAmount).toBe('0.00');
    expect(allocatedCredit.body.allocations).toHaveLength(2);

    // 6. REAL CONCURRENCY TEST: Single-month lease (10,000 EGP) hit by two parallel 6,000 MANUAL payments
    const lease2Res = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', authA)
      .send({
        propertyId: property2Id,
        unitId: unit2Id,
        tenantId,
        startDate: `${yearMonth}-01`,
        endDate: `${yearMonth}-28`,
        monthlyRent: 10000,
        dueDay: 10,
        status: 'ACTIVE',
      })
      .expect(201);
    const lease2Id: string = lease2Res.body.id;
    const singleSchedId: string = lease2Res.body.rentSchedules[0].id;

    const [manualRace1, manualRace2] = await Promise.all([
      request(server)
        .post('/api/v1/payments')
        .set('Authorization', authA)
        .send({
          leaseId: lease2Id,
          amount: 6000,
          paymentDate: todayIso,
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [{ rentScheduleId: singleSchedId, amount: 6000 }],
        }),
      request(server)
        .post('/api/v1/payments')
        .set('Authorization', authA)
        .send({
          leaseId: lease2Id,
          amount: 6000,
          paymentDate: todayIso,
          paymentMethod: 'CASH',
          allocationStrategy: 'MANUAL',
          manualAllocations: [{ rentScheduleId: singleSchedId, amount: 6000 }],
        }),
    ]);

    const manualStatuses = [manualRace1.status, manualRace2.status].sort();
    // Exactly one succeeds (201) and the concurrent over-allocator is rejected (409)!
    expect(manualStatuses).toEqual([201, 409]);

    // Now remaining balance on singleSchedId is 4,000 EGP.
    // Fire two parallel FIFO payments of 3,000 EGP each -> total 6,000: 4,000 allocated, 2,000 lease credit!
    const [fifoRace1, fifoRace2] = await Promise.all([
      request(server)
        .post('/api/v1/payments')
        .set('Authorization', authA)
        .send({
          leaseId: lease2Id,
          amount: 3000,
          paymentDate: todayIso,
          paymentMethod: 'INSTAPAY',
          allocationStrategy: 'FIFO',
        }),
      request(server)
        .post('/api/v1/payments')
        .set('Authorization', authA)
        .send({
          leaseId: lease2Id,
          amount: 3000,
          paymentDate: todayIso,
          paymentMethod: 'INSTAPAY',
          allocationStrategy: 'FIFO',
        }),
    ]);

    expect(fifoRace1.status).toBe(201);
    expect(fifoRace2.status).toBe(201);

    const settledSched = await request(server)
      .get(`/api/v1/rent-schedules/${singleSchedId}`)
      .set('Authorization', authA)
      .expect(200);
    expect(settledSched.body.status).toBe('PAID');
    expect(settledSched.body.allocatedAmount).toBe('10000.00');
    expect(settledSched.body.outstandingAmount).toBe('0.00');

    const totalUnallocatedOnLease2 =
      Number(fifoRace1.body.unallocatedAmount) +
      Number(fifoRace2.body.unallocatedAmount);
    expect(totalUnallocatedOnLease2).toBe(2000);

    // 7. Expenses: property-level, unit-level, cross-property rejection, idempotency & reversal
    // Unit from property2 cannot be linked to expense on property1
    await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', authA)
      .send({
        propertyId: property1Id,
        unitId: unit2Id,
        amount: 500,
        category: 'REPAIRS',
        description: 'Cross-property unit test',
        expenseDate: todayIso,
        paymentMethod: 'CASH',
      })
      .expect(404);

    const exp1 = await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', authA)
      .send({
        propertyId: property1Id,
        unitId: unit1Id,
        amount: 2500,
        category: 'MAINTENANCE',
        description: 'صيانة تكييف شقة 1',
        expenseDate: todayIso,
        paymentMethod: 'CASH',
        vendor: 'فني الصيانة',
        idempotencyKey: 'exp-idem-1',
      })
      .expect(201);

    // Idempotent retry
    const exp1Retry = await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', authA)
      .send({
        propertyId: property1Id,
        amount: 2500,
        category: 'MAINTENANCE',
        description: 'صيانة تكييف شقة 1',
        expenseDate: todayIso,
        paymentMethod: 'CASH',
        idempotencyKey: 'exp-idem-1',
      })
      .expect(201);
    expect(exp1Retry.body.id).toBe(exp1.body.id);

    // Check Property 1 Net Cash Flow: 15,000 collected - 2,500 expenses = 12,500.00
    const prop1BeforeExpRev = await request(server)
      .get(`/api/v1/properties/${property1Id}`)
      .set('Authorization', authA)
      .expect(200);
    expect(
      prop1BeforeExpRev.body.financialSummary.collectedRentCurrentMonth,
    ).toBe('15000.00');
    expect(prop1BeforeExpRev.body.financialSummary.expensesCurrentMonth).toBe(
      '2500.00',
    );
    expect(prop1BeforeExpRev.body.financialSummary.netCashFlowCurrentMonth).toBe(
      '12500.00',
    );

    // Reverse expense -> expenses drop back to 0.00, Net Cash Flow = 15,000.00
    await request(server)
      .post(`/api/v1/expenses/${exp1.body.id}/reverse`)
      .set('Authorization', authA)
      .send({ reason: 'قيد مكرر' })
      .expect(200);

    const prop1AfterExpRev = await request(server)
      .get(`/api/v1/properties/${property1Id}`)
      .set('Authorization', authA)
      .expect(200);
    expect(prop1AfterExpRev.body.financialSummary.expensesCurrentMonth).toBe(
      '0.00',
    );
    expect(prop1AfterExpRev.body.financialSummary.netCashFlowCurrentMonth).toBe(
      '15000.00',
    );

    // 8. Cross-owner IDOR isolation on Payments & Expenses
    await request(server)
      .get(`/api/v1/payments/${manualPay.body.id}`)
      .set('Authorization', authB)
      .expect(404);

    await request(server)
      .post(`/api/v1/payments/${manualPay.body.id}/reverse`)
      .set('Authorization', authB)
      .send({ reason: 'IDOR reverse attempt' })
      .expect(404);

    await request(server)
      .get(`/api/v1/expenses/${exp1.body.id}`)
      .set('Authorization', authB)
      .expect(404);

    // 9. Shareable public payment receipt links, privacy scoping, reversal & revocation
    // Cross-owner IDOR block on share & revoke
    await request(server)
      .post(`/api/v1/payments/${manualPay.body.id}/receipt-share`)
      .set('Authorization', authB)
      .send({})
      .expect(404);

    await request(server)
      .delete(`/api/v1/payments/${manualPay.body.id}/receipt-share`)
      .set('Authorization', authB)
      .expect(404);

    // Generate share link for a POSTED payment
    const sharedPay = await request(server)
      .post(`/api/v1/payments/${fifoRace1.body.id}/receipt-share`)
      .set('Authorization', authA)
      .send({ expiresInDays: 90 })
      .expect(200);

    expect(sharedPay.body.receiptShareToken).toBeTruthy();
    expect(sharedPay.body.receiptSharedAt).toBeTruthy();
    expect(sharedPay.body.hasActiveReceiptShareLink).toBe(true);

    // Calling again without regenerate reuses the active token idempotently
    const reusedShare = await request(server)
      .post(`/api/v1/payments/${fifoRace1.body.id}/receipt-share`)
      .set('Authorization', authA)
      .send({})
      .expect(200);
    expect(reusedShare.body.receiptShareToken).toBe(
      sharedPay.body.receiptShareToken,
    );

    // Zero-login public view returns strictly receipt-scoped fields
    const publicReceipt = await request(server)
      .get(`/api/v1/public/receipts/${sharedPay.body.receiptShareToken}`)
      .expect(200);
    expect(publicReceipt.body.status).toBe('POSTED');
    expect(publicReceipt.body.amount).toBe('3000.00');
    expect(publicReceipt.body.receiptNumber).toMatch(/^RCP-[A-F0-9]{8}$/);
    expect(publicReceipt.body.tenantPhone).toBeUndefined();
    expect(publicReceipt.body.leaseId).toBeUndefined();
    expect(publicReceipt.body.ownerId).toBeUndefined();

    // Reverse the shared payment -> new share attempts return 409, existing public link shows REVERSED
    await request(server)
      .post(`/api/v1/payments/${fifoRace1.body.id}/reverse`)
      .set('Authorization', authA)
      .send({ reason: 'إلغاء بعد المشاركة للتأكد من الختم' })
      .expect(200);

    await request(server)
      .post(`/api/v1/payments/${fifoRace1.body.id}/receipt-share`)
      .set('Authorization', authA)
      .send({})
      .expect(409);

    const publicReversed = await request(server)
      .get(`/api/v1/public/receipts/${sharedPay.body.receiptShareToken}`)
      .expect(200);
    expect(publicReversed.body.status).toBe('REVERSED');
    expect(publicReversed.body.reversalReason).toBe(
      'إلغاء بعد المشاركة للتأكد من الختم',
    );

    // Revoking the share link causes the public endpoint to return 404
    const revoked = await request(server)
      .delete(`/api/v1/payments/${fifoRace1.body.id}/receipt-share`)
      .set('Authorization', authA)
      .expect(200);
    expect(revoked.body.receiptShareToken).toBeNull();
    expect(revoked.body.hasActiveReceiptShareLink).toBe(false);

    await request(server)
      .get(`/api/v1/public/receipts/${sharedPay.body.receiptShareToken}`)
      .expect(404);
  });
});
