import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureNestApp } from '../src/app.setup';
import { getTodayIsoInTimezone } from '../src/common/utils/date.utils';
import { PrismaService } from '../src/database/prisma.service';
import { MockMailTransport } from '../src/modules/mail/transports/mock-mail.transport';
import { getMonthDateBounds } from '../src/modules/reports/domain/financial-reporting-engine';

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

function shiftMonth(
  year: number,
  month1Based: number,
  deltaMonths: number,
): { year: number; month: number } {
  const idx = year * 12 + (month1Based - 1) + deltaMonths;
  return {
    year: Math.floor(idx / 12),
    month: (idx % 12) + 1,
  };
}

function extractVerificationToken(text: string): string {
  const match = text.match(/\/verify-email\?token=([^\s"'<>]+)/);
  if (!match?.[1]) {
    throw new Error('Verification token URL not found in mock email');
  }
  return decodeURIComponent(match[1]);
}

describe('Phase 4 Financial Dashboard & Reports — Reconciliation, Isolation & Exports (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mockMail: MockMailTransport;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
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
      preferredLanguage?: string;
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

  it('reconciles all 11 dashboard KPIs, all 6 reports, deposit/reversal/void exclusions, cross-owner isolation, and CSV/XLSX exports', async () => {
    const server = app.getHttpServer();
    const todayIso = getTodayIsoInTimezone('Africa/Cairo');
    const todayYear = Number(todayIso.slice(0, 4));
    const todayMonth = Number(todayIso.slice(5, 7));

    // Deterministic 3-month window anchored around today (prevMonth, currentMonth, nextMonth)
    const prev = shiftMonth(todayYear, todayMonth, -1);
    const next = shiftMonth(todayYear, todayMonth, 1);

    const prevBounds = getMonthDateBounds(prev.year, prev.month);
    const currBounds = getMonthDateBounds(todayYear, todayMonth);
    const nextBounds = getMonthDateBounds(next.year, next.month);

    const prevDueDate = `${prev.year}-${String(prev.month).padStart(2, '0')}-05`;
    const currMidDate = `${todayYear}-${String(todayMonth).padStart(2, '0')}-01`;

    // 1. Register & verify Landlord A and Landlord B
    const tokenA = await registerAndVerifyToken(server, {
      fullName: 'أحمد مالك التقارير',
      email: 'reports.owner.a@example.eg',
      phone: '+201011112222',
      password: 'Password#2026',
      preferredLanguage: 'ar',
    });

    const tokenB = await registerAndVerifyToken(server, {
      fullName: 'سارة مالكة معزولة',
      email: 'reports.owner.b@example.eg',
      phone: '+201033334444',
      password: 'Password#2026',
      preferredLanguage: 'en',
    });

    // 2. Owner A creates 2 properties (Prop 1 with 2 units: 1 occupied, 1 vacant; Prop 2 with 1 occupied unit)
    const prop1Res = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'عمارة المعادي المالية',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '10 شارع 9، المعادي',
        city: 'القاهرة',
        district: 'المعادي',
      })
      .expect(201);
    const prop1Id = (prop1Res.body as { id: string }).id;

    const prop2Res = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'مقر مدينة نصر التجاري',
        propertyType: 'COMMERCIAL',
        address: '25 شارع عباس العقاد',
        city: 'القاهرة',
        district: 'مدينة نصر',
      })
      .expect(201);
    const prop2Id = (prop2Res.body as { id: string }).id;

    const unit1Res = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop1Id,
        unitNumber: 'A-101',
        unitType: 'APARTMENT',
      })
      .expect(201);
    const unit1Id = (unit1Res.body as { id: string }).id;

    // Vacant unit under Prop 1
    await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop1Id,
        unitNumber: 'A-102',
        unitType: 'APARTMENT',
      })
      .expect(201);

    const unit2Res = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop2Id,
        unitNumber: 'S-01',
        unitType: 'SHOP',
      })
      .expect(201);
    const unit2Id = (unit2Res.body as { id: string }).id;

    const tenant1Res = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'محمود كريم',
        phone: '+201055556666',
      })
      .expect(201);
    const tenant1Id = (tenant1Res.body as { id: string }).id;

    const tenant2Res = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'شركة النيل للتجارة',
        phone: '+201077778888',
      })
      .expect(201);
    const tenant2Id = (tenant2Res.body as { id: string }).id;

    // 3. Create 2 active leases covering prevMonth..nextMonth (3 monthly schedules each)
    // Lease 1: 10,000 EGP/month due on day 5
    const lease1Res = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop1Id,
        unitId: unit1Id,
        tenantId: tenant1Id,
        startDate: prevBounds.fromDate,
        endDate: nextBounds.toDate,
        monthlyRent: 10000,
        dueDay: 5,
        securityDeposit: 20000,
        status: 'ACTIVE',
      })
      .expect(201);
    const lease1Id = (lease1Res.body as { id: string }).id;

    // Lease 2: 5,000 EGP/month due on day 5
    const lease2Res = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop2Id,
        unitId: unit2Id,
        tenantId: tenant2Id,
        startDate: prevBounds.fromDate,
        endDate: nextBounds.toDate,
        monthlyRent: 5000,
        dueDay: 5,
        securityDeposit: 10000,
        status: 'ACTIVE',
      })
      .expect(201);
    const lease2Id = (lease2Res.body as { id: string }).id;

    // 4. Record Security Deposit collection of 20,000 EGP on Lease 1 — MUST NEVER appear in Collected Rent!
    await request(server)
      .post(`/api/v1/leases/${lease1Id}/deposits`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'COLLECTION',
        amount: 20000,
        transactionDate: currMidDate,
        paymentMethod: 'BANK_TRANSFER',
      })
      .expect(201);

    // 5. Record Payments:
    // - Lease 1: 14,000 EGP paid in currentMonth via INSTAPAY (FIFO settles prevMonth 10,000 + 4,000 partial on currentMonth -> 6,000 remains on currentMonth!)
    await request(server)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        leaseId: lease1Id,
        amount: 14000,
        paymentDate: currMidDate,
        paymentMethod: 'INSTAPAY',
        referenceNumber: 'IPN-P4-001',
        allocationStrategy: 'FIFO',
        idempotencyKey: 'p4-pay-1',
      })
      .expect(201);

    // - Lease 1: 9,000 EGP payment recorded & immediately REVERSED — MUST NOT count in collected rent!
    const revPayRes = await request(server)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        leaseId: lease1Id,
        amount: 9000,
        paymentDate: currMidDate,
        paymentMethod: 'CASH',
        allocationStrategy: 'FIFO',
        idempotencyKey: 'p4-pay-rev',
      })
      .expect(201);
    const revPayId = (revPayRes.body as { id: string }).id;

    await request(server)
      .post(`/api/v1/payments/${revPayId}/reverse`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reason: 'Duplicate entry test reversal' })
      .expect(200);

    // - Lease 2: 2,000 EGP paid in prevMonth via CASH (leaves 3,000 overdue on prevMonth + 5,000 unpaid on currentMonth)
    await request(server)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        leaseId: lease2Id,
        amount: 2000,
        paymentDate: prevDueDate,
        paymentMethod: 'CASH',
        allocationStrategy: 'FIFO',
        idempotencyKey: 'p4-pay-2',
      })
      .expect(201);

    // 6. Record Expenses:
    // - Prop 1: 1,500 EGP MAINTENANCE in currentMonth
    await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop1Id,
        category: 'MAINTENANCE',
        amount: 1500,
        expenseDate: currMidDate,
        paymentMethod: 'CASH',
        description: 'صيانة المصعد الشهرية',
        idempotencyKey: 'p4-exp-1',
      })
      .expect(201);

    // - Prop 2: 500 EGP UTILITIES in currentMonth
    await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop2Id,
        unitId: unit2Id,
        category: 'UTILITIES',
        amount: 500,
        expenseDate: currMidDate,
        paymentMethod: 'INSTAPAY',
        description: 'فاتورة كهرباء المحل',
        idempotencyKey: 'p4-exp-2',
      })
      .expect(201);

    // - Prop 1: 4,000 EGP expense recorded & REVERSED — MUST NOT count!
    const revExpRes = await request(server)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: prop1Id,
        category: 'REPAIRS',
        amount: 4000,
        expenseDate: currMidDate,
        paymentMethod: 'CASH',
        description: 'مصروف تجريبي معكوس',
        idempotencyKey: 'p4-exp-rev',
      })
      .expect(201);
    const revExpId = (revExpRes.body as { id: string }).id;

    await request(server)
      .post(`/api/v1/expenses/${revExpId}/reverse`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reason: 'Entered on wrong property' })
      .expect(200);

    // 7. Reconcile Dashboard Summary for Current Month
    const dashRes = await request(server)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({
        fromDate: currBounds.fromDate,
        toDate: currBounds.toDate,
        chartMonths: 3,
      })
      .expect(200);

    const dash = dashRes.body as {
      kpis: {
        totalProperties: number;
        totalUnits: number;
        occupiedUnits: number;
        vacantUnits: number;
        expectedRent: string;
        collectedRent: string;
        totalExpenses: string;
        netCashFlow: string;
        collectionRate: number;
        overdueRent: string;
      };
      propertySummaries: Array<{
        propertyId: string;
        collectedRent: string;
        expenses: string;
        netCashFlow: string;
      }>;
      monthlySeries: Array<{ month: string; collectedRent: string }>;
    };

    expect(dash.kpis.totalProperties).toBe(2);
    expect(dash.kpis.totalUnits).toBe(3);
    expect(dash.kpis.occupiedUnits).toBe(2);
    expect(dash.kpis.vacantUnits).toBe(1);
    // Current month expected = 10,000 (Lease 1) + 5,000 (Lease 2) = 15,000.00
    expect(dash.kpis.expectedRent).toBe('15000.00');
    // Current month cash collected = 14,000.00 (excludes 20,000 deposit and 9,000 reversed payment!)
    expect(dash.kpis.collectedRent).toBe('14000.00');
    // Current month valid expenses = 1,500 + 500 = 2,000.00 (excludes 4,000 reversed expense!)
    expect(dash.kpis.totalExpenses).toBe('2000.00');
    // Net cash flow = 14,000 - 2,000 = 12,000.00
    expect(dash.kpis.netCashFlow).toBe('12000.00');
    // Allocated on current month schedules = 4,000 / 15,000 = 26.7%
    expect(dash.kpis.collectionRate).toBe(26.7);
    // At least the 3,000.00 overdue remainder from Lease 2 prevMonth is overdue!
    expect(Number(dash.kpis.overdueRent)).toBeGreaterThanOrEqual(3000);
    expect(dash.propertySummaries).toHaveLength(2);
    expect(dash.monthlySeries.length).toBeGreaterThanOrEqual(3);

    // 8. Reconcile all 6 Financial Reports
    const rentColRes = await request(server)
      .get('/api/v1/reports/rent-collection')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({ fromDate: currBounds.fromDate, toDate: currBounds.toDate })
      .expect(200);
    expect(rentColRes.body.summary.collectedRent).toBe('14000.00');
    expect(rentColRes.body.summary.paymentsCount).toBe(1);

    const outRes = await request(server)
      .get('/api/v1/reports/outstanding-balances')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({ asOfDate: currBounds.toDate })
      .expect(200);
    // Unpaid as of end of currentMonth: Lease 1 currMonth (6,000) + Lease 2 prevMonth (3,000) + Lease 2 currMonth (5,000) = 14,000.00
    expect(outRes.body.summary.totalOutstanding).toBe('14000.00');
    expect(outRes.body.summary.schedulesCount).toBe(3);

    const overdueRes = await request(server)
      .get('/api/v1/reports/overdue-rent')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({ asOfDate: nextBounds.toDate })
      .expect(200);
    // As of nextMonth end, all 3 unpaid schedules up through currMonth + both nextMonth schedules (due day 5 < month end) are overdue
    expect(overdueRes.body.summary.overdueSchedulesCount).toBe(5);
    expect(overdueRes.body.summary.totalOverdueAmount).toBe('29000.00');

    const expRes = await request(server)
      .get('/api/v1/reports/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({ fromDate: currBounds.fromDate, toDate: currBounds.toDate })
      .expect(200);
    expect(expRes.body.summary.totalExpenses).toBe('2000.00');
    expect(expRes.body.summary.expensesCount).toBe(2);
    expect(expRes.body.summary.categoryBreakdown).toHaveLength(2);
    expect(expRes.body.summary.categoryBreakdown[0].category).toBe(
      'MAINTENANCE',
    );
    expect(expRes.body.summary.categoryBreakdown[0].sharePercent).toBe(75);

    const profRes = await request(server)
      .get('/api/v1/reports/property-profitability')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({ fromDate: currBounds.fromDate, toDate: currBounds.toDate })
      .expect(200);
    expect(profRes.body.summary.totalCollectedRent).toBe('14000.00');
    expect(profRes.body.summary.totalExpenses).toBe('2000.00');
    expect(profRes.body.summary.totalNetCashFlow).toBe('12000.00');

    const cfRes = await request(server)
      .get('/api/v1/reports/monthly-cash-flow')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({ fromDate: prevBounds.fromDate, toDate: nextBounds.toDate })
      .expect(200);
    expect(cfRes.body.rows).toHaveLength(3);
    expect(cfRes.body.summary.totalCollectedRent).toBe('16000.00');
    expect(cfRes.body.summary.totalExpenses).toBe('2000.00');
    expect(cfRes.body.summary.totalNetCashFlow).toBe('14000.00');

    // 9. Verify Cross-Owner Isolation (Landlord B must see zero of Landlord A's data)
    const dashB = await request(server)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${tokenB}`)
      .query({ fromDate: currBounds.fromDate, toDate: currBounds.toDate })
      .expect(200);
    expect(dashB.body.kpis.totalProperties).toBe(0);
    expect(dashB.body.kpis.collectedRent).toBe('0.00');
    expect(dashB.body.kpis.totalExpenses).toBe('0.00');

    // 10. Verify Server-Generated CSV (UTF-8 BOM) & Excel (.xlsx) Exports
    const csvRes = await request(server)
      .get('/api/v1/reports/rent-collection/export')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({
        format: 'csv',
        locale: 'ar',
        fromDate: currBounds.fromDate,
        toDate: currBounds.toDate,
      })
      .expect(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.headers['content-disposition']).toContain('.csv');
    expect(csvRes.text.startsWith('\uFEFF')).toBe(true);
    expect(csvRes.text).toContain('محمود كريم');
    expect(csvRes.text).toContain('14000.00');

    const xlsxRes = await request(server)
      .get('/api/v1/reports/expenses/export')
      .set('Authorization', `Bearer ${tokenA}`)
      .query({
        format: 'xlsx',
        locale: 'en',
        fromDate: currBounds.fromDate,
        toDate: currBounds.toDate,
      })
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(xlsxRes.headers['content-type']).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(xlsxRes.headers['content-disposition']).toContain('.xlsx');
    const xlsxBuf = xlsxRes.body as Buffer;
    expect(xlsxBuf.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(xlsxBuf.length).toBeGreaterThan(1000);
  });
});
