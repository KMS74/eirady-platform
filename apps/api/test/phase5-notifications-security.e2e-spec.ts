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

describe('Phase 5 Production Readiness — Notifications, Idempotency & Security Headers (e2e)', () => {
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

  it('exposes hardened security headers, X-Request-Id, idempotent overdue notification scanning, and strict owner isolation', async () => {
    const server = app.getHttpServer();

    // 1. Health readiness + Helmet + Request Correlation Header
    const healthRes = await request(server).get('/api/v1/health').expect(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.body.database).toBe('connected');
    expect(typeof healthRes.body.uptimeSeconds).toBe('number');
    expect(healthRes.headers['x-request-id']).toBeDefined();
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');

    // 2. Register & verify Owner A & Owner B
    const tokenA = await registerAndVerifyToken(server, {
      fullName: 'مالك التنبيهات',
      email: 'alerts.owner.a@example.eg',
      phone: '+201022223333',
      password: 'Password#2026',
    });

    const tokenB = await registerAndVerifyToken(server, {
      fullName: 'مالك آخر',
      email: 'alerts.owner.b@example.eg',
      phone: '+201044445555',
      password: 'Password#2026',
    });

    // 3. Owner A creates an active lease starting last month so at least 1 schedule is strictly overdue
    const todayIso = getTodayIsoInTimezone('Africa/Cairo');
    const prev = shiftMonth(
      Number(todayIso.slice(0, 4)),
      Number(todayIso.slice(5, 7)),
      -1,
    );
    const prevBounds = getMonthDateBounds(prev.year, prev.month);
    const currBounds = getMonthDateBounds(
      Number(todayIso.slice(0, 4)),
      Number(todayIso.slice(5, 7)),
    );

    const propRes = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'عمارة التنبيهات',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '12 شارع النصر',
        city: 'القاهرة',
      })
      .expect(201);

    const unitRes = await request(server)
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: propRes.body.id,
        unitNumber: 'U-10',
        unitType: 'APARTMENT',
      })
      .expect(201);

    const tenantRes = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'مستأجر متأخر',
        phone: '+201066667777',
      })
      .expect(201);

    await request(server)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        propertyId: propRes.body.id,
        unitId: unitRes.body.id,
        tenantId: tenantRes.body.id,
        startDate: prevBounds.fromDate,
        endDate: currBounds.toDate,
        monthlyRent: 7500,
        dueDay: 1,
        securityDeposit: 0,
        status: 'ACTIVE',
      })
      .expect(201);

    // 4. First scan generates overdue alert(s)
    const scan1 = await request(server)
      .post('/api/v1/notifications/scan')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(scan1.body.createdCount).toBeGreaterThanOrEqual(1);

    // 5. Repeat scan MUST be 100% idempotent (0 duplicates created)
    const scan2 = await request(server)
      .post('/api/v1/notifications/scan')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(scan2.body.createdCount).toBe(0);

    // 6. List notifications for Owner A vs Owner B
    const listA = await request(server)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(listA.body.unreadCount).toBeGreaterThanOrEqual(1);
    const firstAlertId = (listA.body.items as Array<{ id: string }>)[0]!.id;

    const listB = await request(server)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(listB.body.unreadCount).toBe(0);
    expect(listB.body.items).toHaveLength(0);

    // 7. Cross-owner IDOR mark-as-read MUST be rejected with 404
    await request(server)
      .patch(`/api/v1/notifications/${firstAlertId}/read`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    // 8. Owner A marks one read and then marks all read
    const readOne = await request(server)
      .patch(`/api/v1/notifications/${firstAlertId}/read`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(readOne.body.readAt).not.toBeNull();

    await request(server)
      .post('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const listAfter = await request(server)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(listAfter.body.unreadCount).toBe(0);
    expect(listAfter.body.totalCount).toBeGreaterThanOrEqual(1);

    // 9. Mark unread + category/search filtering + cross-owner IDOR checks
    await request(server)
      .patch(`/api/v1/notifications/${firstAlertId}/unread`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    const unreadOne = await request(server)
      .patch(`/api/v1/notifications/${firstAlertId}/unread`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(unreadOne.body.readAt).toBeNull();

    const rentOnly = await request(server)
      .get('/api/v1/notifications?category=RENT&search=U-10')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(rentOnly.body.totalCount).toBeGreaterThanOrEqual(1);

    const billingOnly = await request(server)
      .get('/api/v1/notifications?category=BILLING')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(billingOnly.body.totalCount).toBe(0);

    // 10. Cross-owner delete MUST be rejected with 404
    await request(server)
      .delete(`/api/v1/notifications/${firstAlertId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    // 11. Clear read only deletes read notifications (leaving the unread one intact)
    await request(server)
      .delete('/api/v1/notifications/read')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const remainingAfterClear = await request(server)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(remainingAfterClear.body.unreadCount).toBe(1);
    expect(remainingAfterClear.body.totalCount).toBe(1);

    // 12. Delete single notification
    await request(server)
      .delete(`/api/v1/notifications/${firstAlertId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const emptyAfterDelete = await request(server)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(emptyAfterDelete.body.totalCount).toBe(0);
    expect(emptyAfterDelete.body.items).toHaveLength(0);
  });
});
