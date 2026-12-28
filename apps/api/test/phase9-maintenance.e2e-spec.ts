import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureNestApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { MockMailTransport } from '../src/modules/mail/transports/mock-mail.transport';

// Minimal valid 1x1 PNG buffer (magic bytes: 89 50 4E 47 0D 0A 1A 0A)
const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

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

describe('Phase 9 Maintenance Tickets & Milestone 2F Periodic Inspections (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mockMail: MockMailTransport;

  async function cleanDatabase(db: PrismaService): Promise<void> {
    await db.auditLog.deleteMany();
    await db.notification.deleteMany();
    await db.maintenanceRequest.deleteMany();
    await db.paymentAllocation.deleteMany();
    await db.payment.deleteMany();
    await db.depositTransaction.deleteMany();
    await db.inspectionAddendum.deleteMany();
    await db.inspectionItem.deleteMany();
    await db.unitInspection.deleteMany();
    await db.rentSchedule.deleteMany();
    await db.rentAmendment.deleteMany();
    await db.expense.deleteMany();
    await db.lease.deleteMany();
    await db.attachment.deleteMany();
    await db.unit.deleteMany();
    await db.property.deleteMany();
    await db.tenant.deleteMany();
    await db.billingInvoice.deleteMany();
    await db.subscription.deleteMany();
    await db.emailVerificationToken.deleteMany();
    await db.passwordResetToken.deleteMany();
    await db.refreshToken.deleteMany();
    await db.emailDispatch.deleteMany();
    await db.user.deleteMany();
  }

  async function registerAndLogin(email: string, fullName: string) {
    mockMail.clearOutbox();
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email,
        password: 'Password#2026',
        fullName,
        preferredLanguage: 'ar',
      })
      .expect(201);

    const lastEmail = mockMail.findLatestByRecipient(email);
    const token = extractVerificationToken(lastEmail?.text ?? '');

    const verifyRes = await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(200);

    return {
      accessToken: extractAccessToken(verifyRes.headers['set-cookie']),
      userId: verifyRes.body.user.id as string,
    };
  }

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

  it('covers periodic inspections, inspection->maintenance bridge, atomic expense/deposit settlement, rollback, vacant unit status, IDOR & FREE gating', async () => {
    const owner1 = await registerAndLogin('maint.owner1@eirady.eg', 'مالك صيانة 1');
    const owner2 = await registerAndLogin('maint.owner2@eirady.eg', 'مالك صيانة 2');

    const auth1 = { Cookie: `pms_access_token=${owner1.accessToken}` };
    const auth2 = { Cookie: `pms_access_token=${owner2.accessToken}` };

    // 1. Setup Property, Occupied Unit, Vacant Unit, Tenant, Active Lease + Collected Deposit
    const propRes = await request(app.getHttpServer())
      .post('/api/v1/properties')
      .set(auth1)
      .send({
        name: 'عمارة الصيانة',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '20 شارع النيل',
        city: 'الجيزة',
      })
      .expect(201);
    const propertyId = propRes.body.id as string;

    const unitRes = await request(app.getHttpServer())
      .post('/api/v1/units')
      .set(auth1)
      .send({
        propertyId,
        unitNumber: 'شقة 4',
        unitType: 'APARTMENT',
      })
      .expect(201);
    const unitId = unitRes.body.id as string;

    const vacantUnitRes = await request(app.getHttpServer())
      .post('/api/v1/units')
      .set(auth1)
      .send({
        propertyId,
        unitNumber: 'شقة 5',
        unitType: 'APARTMENT',
      })
      .expect(201);
    const vacantUnitId = vacantUnitRes.body.id as string;

    const tenantRes = await request(app.getHttpServer())
      .post('/api/v1/tenants')
      .set(auth1)
      .send({
        fullName: 'حسام الدين علي',
        phone: '01055443322',
      })
      .expect(201);

    const leaseRes = await request(app.getHttpServer())
      .post('/api/v1/leases')
      .set(auth1)
      .send({
        propertyId,
        unitId,
        tenantId: tenantRes.body.id,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        monthlyRent: 7000,
        dueDay: 1,
        securityDeposit: 14000,
        status: 'ACTIVE',
      })
      .expect(201);
    const leaseId = leaseRes.body.id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set(auth1)
      .send({
        type: 'COLLECTION',
        amount: 14000,
        transactionDate: '2026-01-01',
        paymentMethod: 'INSTAPAY',
      })
      .expect(201);

    // 2. Milestone 2F — Periodic Inspections (multiple allowed on ACTIVE lease, MOVE_IN still unique)
    const moveInRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({ type: 'MOVE_IN', inspectedAt: '2026-01-01', keysCount: 3 })
      .expect(201);
    const moveInId = moveInRes.body.id as string;

    // Duplicate MOVE_IN must still be rejected (409)
    await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({ type: 'MOVE_IN' })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/finalize`)
      .set(auth1)
      .expect(201);

    // Create TWO PERIODIC inspections on the same ACTIVE lease
    const periodic1Res = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({ type: 'PERIODIC', inspectedAt: '2026-04-01' })
      .expect(201);
    expect(periodic1Res.body.type).toBe('PERIODIC');
    expect(periodic1Res.body.items).toHaveLength(9);

    const periodic2Res = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({ type: 'PERIODIC', inspectedAt: '2026-08-01' })
      .expect(201);
    expect(periodic2Res.body.type).toBe('PERIODIC');

    const leaseInspectionsRes = await request(app.getHttpServer())
      .get(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .expect(200);
    expect(leaseInspectionsRes.body.periodic).toHaveLength(2);
    expect(leaseInspectionsRes.body.periodic[0].id).toBe(periodic2Res.body.id);

    // 3. Milestone 2F — Inspection-to-Maintenance Bridge
    const moveOutRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({ type: 'MOVE_OUT', inspectedAt: '2026-12-20' })
      .expect(201);
    const moveOutId = moveOutRes.body.id as string;

    const updatedItems = moveOutRes.body.items.map(
      (item: {
        areaKey: string;
        label: string;
        condition: string;
        notes: string | null;
        sortOrder: number;
      }) =>
        item.areaKey === 'BATHROOM_PLUMBING'
          ? {
              areaKey: item.areaKey,
              label: item.label,
              condition: 'DAMAGED',
              notes: 'كسر خلاط حوض الحمام',
              estimatedRepairCost: 1200,
              sortOrder: item.sortOrder,
            }
          : {
              areaKey: item.areaKey,
              label: item.label,
              condition: item.condition,
              notes: item.notes,
              sortOrder: item.sortOrder,
            },
    );

    await request(app.getHttpServer())
      .put(`/api/v1/inspections/${moveOutId}/items`)
      .set(auth1)
      .send({ items: updatedItems })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveOutId}/finalize`)
      .set(auth1)
      .expect(201);

    const compareBefore = await request(app.getHttpServer())
      .get(`/api/v1/leases/${leaseId}/inspections/comparison`)
      .set(auth1)
      .expect(200);
    const plumbingRow = compareBefore.body.rows.find(
      (r: { areaKey: string }) => r.areaKey === 'BATHROOM_PLUMBING',
    );
    expect(plumbingRow.moveOutItemId).toBeTruthy();
    expect(plumbingRow.linkedMaintenanceRequestId).toBeNull();

    // Create maintenance ticket directly from the damaged Move-Out item (without passing leaseId -> auto-resolved)
    const bridgeTicketRes = await request(app.getHttpServer())
      .post('/api/v1/maintenance')
      .set(auth1)
      .send({
        propertyId,
        unitId,
        sourceInspectionItemId: plumbingRow.moveOutItemId,
        title: 'إصلاح خلاط حوض الحمام',
        description: 'كسر خلاط حوض الحمام من محضر التسليم',
        category: 'PLUMBING',
        priority: 'HIGH',
        estimatedCost: 1200,
        costBearer: 'SHARED',
        vendor: 'أبو كريم السباك - 01122334455',
      })
      .expect(201);

    const bridgeTicketId = bridgeTicketRes.body.id as string;
    expect(bridgeTicketRes.body.leaseId).toBe(leaseId);
    expect(bridgeTicketRes.body.sourceInspectionItemId).toBe(
      plumbingRow.moveOutItemId,
    );
    expect(bridgeTicketRes.body.status).toBe('OPEN');

    // Verify comparison endpoint now links back to the created maintenance ticket
    const compareAfter = await request(app.getHttpServer())
      .get(`/api/v1/leases/${leaseId}/inspections/comparison`)
      .set(auth1)
      .expect(200);
    const plumbingRowAfter = compareAfter.body.rows.find(
      (r: { areaKey: string }) => r.areaKey === 'BATHROOM_PLUMBING',
    );
    expect(plumbingRowAfter.linkedMaintenanceRequestId).toBe(bridgeTicketId);

    // 4. Upload photo, attach to ticket, transition OPEN -> IN_PROGRESS
    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/attachments/upload')
      .set(auth1)
      .field('entityType', 'MAINTENANCE')
      .attach('file', VALID_PNG_BUFFER, {
        filename: 'broken-faucet.png',
        contentType: 'image/png',
      })
      .expect(201);
    const photoId = uploadRes.body.id as string;

    const attachedRes = await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${bridgeTicketId}/photos`)
      .set(auth1)
      .send({ attachmentId: photoId })
      .expect(201);
    expect(attachedRes.body.photos).toHaveLength(1);

    const inProgressRes = await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${bridgeTicketId}/status`)
      .set(auth1)
      .send({ status: 'IN_PROGRESS', notes: 'الفني بدأ المعاينة' })
      .expect(201);
    expect(inProgressRes.body.status).toBe('IN_PROGRESS');
    expect(inProgressRes.body.timeline.length).toBeGreaterThanOrEqual(2);

    // 5. Atomic SHARED settlement rollback test: tenantShare exceeds held deposit (14,000) -> 409 & zero leaked Expense
    const expensesBeforeRollback = await prisma.expense.count({
      where: { ownerId: owner1.userId },
    });
    await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${bridgeTicketId}/resolve`)
      .set(auth1)
      .send({
        actualCost: 20500,
        costBearer: 'SHARED',
        createExpense: {
          amount: 500,
          paymentMethod: 'CASH',
        },
        deductFromDeposit: {
          amount: 20000,
          reason: 'تجاوز رصيد التأمين',
        },
      })
      .expect(409);

    const expensesAfterRollback = await prisma.expense.count({
      where: { ownerId: owner1.userId },
    });
    expect(expensesAfterRollback).toBe(expensesBeforeRollback);

    const ticketAfterRollback = await request(app.getHttpServer())
      .get(`/api/v1/maintenance/${bridgeTicketId}`)
      .set(auth1)
      .expect(200);
    expect(ticketAfterRollback.body.status).toBe('IN_PROGRESS');

    // 6. Valid Atomic SHARED settlement: 500 EGP Expense (owner) + 700 EGP Deposit Deduction (tenant)
    const resolvedSharedRes = await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${bridgeTicketId}/resolve`)
      .set(auth1)
      .send({
        actualCost: 1200,
        costBearer: 'SHARED',
        createExpense: {
          amount: 500,
          paymentMethod: 'CASH',
        },
        deductFromDeposit: {
          amount: 700,
          reason: 'إصلاح خلاط حوض الحمام',
        },
        resolutionNotes: 'تم تغيير الخلاط وتقسيم التكلفة',
      })
      .expect(201);

    expect(resolvedSharedRes.body.status).toBe('RESOLVED');
    expect(resolvedSharedRes.body.actualCost).toBe('1200.00');
    expect(resolvedSharedRes.body.expenseId).toBeTruthy();
    expect(resolvedSharedRes.body.depositTransactionId).toBeTruthy();

    const createdExpense = await prisma.expense.findUnique({
      where: { id: resolvedSharedRes.body.expenseId },
    });
    expect(createdExpense).not.toBeNull();
    expect(createdExpense!.amount.toFixed(2)).toBe('500.00');
    expect(createdExpense!.category).toBe('REPAIRS');

    const createdDepositTx = await prisma.depositTransaction.findUnique({
      where: { id: resolvedSharedRes.body.depositTransactionId },
    });
    expect(createdDepositTx).not.toBeNull();
    expect(createdDepositTx!.type).toBe('DEDUCTION');
    expect(createdDepositTx!.amount.toFixed(2)).toBe('700.00');

    // Terminal status guard: RESOLVED cannot transition back to OPEN (409)
    await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${bridgeTicketId}/status`)
      .set(auth1)
      .send({ status: 'OPEN' })
      .expect(409);

    // Resolved ticket photo lock: deleting photo via maintenance OR attachments endpoint returns 409
    await request(app.getHttpServer())
      .delete(`/api/v1/maintenance/${bridgeTicketId}/photos/${photoId}`)
      .set(auth1)
      .expect(409);

    await request(app.getHttpServer())
      .delete(`/api/v1/attachments/${photoId}`)
      .set(auth1)
      .expect(409);

    // 7. Vacant Unit Status Toggle (ACTIVE -> MAINTENANCE) + OWNER Expense Settlement
    const vacantTicketRes = await request(app.getHttpServer())
      .post('/api/v1/maintenance')
      .set(auth1)
      .send({
        propertyId,
        unitId: vacantUnitId,
        title: 'صيانة دهان شقة 5 قبل التأجير',
        category: 'PAINTING',
        priority: 'URGENT',
        costBearer: 'OWNER',
        markUnitMaintenance: true,
      })
      .expect(201);
    const vacantTicketId = vacantTicketRes.body.id as string;

    const unitDuringMaint = await prisma.unit.findUnique({
      where: { id: vacantUnitId },
    });
    expect(unitDuringMaint!.administrativeStatus).toBe('MAINTENANCE');

    const resolvedVacantRes = await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${vacantTicketId}/resolve`)
      .set(auth1)
      .send({
        actualCost: 900,
        costBearer: 'OWNER',
        createExpense: {
          amount: 900,
          paymentMethod: 'INSTAPAY',
        },
      })
      .expect(201);
    expect(resolvedVacantRes.body.expenseId).toBeTruthy();
    expect(resolvedVacantRes.body.depositTransactionId).toBeNull();

    // 8. Create an OPEN ticket (for KPI & dashboard count) and a CANCELED ticket
    await request(app.getHttpServer())
      .post('/api/v1/maintenance')
      .set(auth1)
      .send({
        propertyId,
        title: 'إصلاح إنارة السلم',
        category: 'ELECTRICAL',
        priority: 'URGENT',
      })
      .expect(201);

    const cancelTicketRes = await request(app.getHttpServer())
      .post('/api/v1/maintenance')
      .set(auth1)
      .send({
        propertyId,
        title: 'بلاغ مكرر',
        category: 'OTHER',
        priority: 'LOW',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${cancelTicketRes.body.id}/status`)
      .set(auth1)
      .send({ status: 'CANCELED', notes: 'تم الإلغاء لتكرار البلاغ' })
      .expect(201);

    // 9. Server-side pagination + KPI summary + Dashboard Summary
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/maintenance?page=1&limit=2')
      .set(auth1)
      .expect(200);
    expect(listRes.body.data).toHaveLength(2);
    expect(listRes.body.meta.total).toBe(4);
    expect(listRes.body.meta.totalPages).toBe(2);
    expect(listRes.body.summary).toMatchObject({
      openCount: 1,
      inProgressCount: 0,
      resolvedCount: 2,
      canceledCount: 1,
      urgentCount: 1,
      totalActualCost: '2100.00',
    });

    const dashRes = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set(auth1)
      .expect(200);
    expect(dashRes.body.maintenanceSummary).toEqual({
      openCount: 1,
      inProgressCount: 0,
      urgentCount: 1,
    });

    // 10. Cross-owner IDOR protection (Owner 2 gets 404 on Owner 1's tickets)
    await request(app.getHttpServer())
      .get(`/api/v1/maintenance/${bridgeTicketId}`)
      .set(auth2)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/maintenance/${bridgeTicketId}/status`)
      .set(auth2)
      .send({ status: 'CANCELED' })
      .expect(404);

    // 11. Downgrade Owner 1 to FREE -> writes blocked (402 FEATURE_NOT_IN_PLAN, requiredPlan: STARTER), reads still work (200)
    await prisma.subscription.update({
      where: { ownerId: owner1.userId },
      data: {
        plan: 'FREE',
        status: 'EXPIRED',
        trialEndsAt: new Date(Date.now() - 86_400_000),
      },
    });

    const freeWriteRes = await request(app.getHttpServer())
      .post('/api/v1/maintenance')
      .set(auth1)
      .send({
        propertyId,
        title: 'محاولة بعد انتهاء الباقة',
        category: 'OTHER',
      })
      .expect(402);
    expect(freeWriteRes.body.code).toBe('FEATURE_NOT_IN_PLAN');
    expect(freeWriteRes.body.entitlement?.feature).toBe('maintenance');
    expect(freeWriteRes.body.entitlement?.requiredPlan).toBe('STARTER');

    // Soft-downgrade read continuity
    await request(app.getHttpServer())
      .get('/api/v1/maintenance')
      .set(auth1)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/v1/maintenance/${bridgeTicketId}`)
      .set(auth1)
      .expect(200);
  });
});
