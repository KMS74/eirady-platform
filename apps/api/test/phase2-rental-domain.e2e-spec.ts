import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureNestApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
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

describe('Phase 2 Rental Domain — Leases, Attachments, Schedules, Amendments & Deposits (e2e)', () => {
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

  it('manages contract S3 uploads, idempotent month-end schedule generation, overlap blocking, rent amendments, deposit ledger isolation, early termination voiding, and cross-owner protection', async () => {
    const server = app.getHttpServer();

    // 1. Register & verify Owner A & Owner B
    const authA = await registerAndVerifyOwner(server, {
      fullName: 'أحمد منصور',
      email: 'owner.phase2.a@example.com',
      password: 'StrongPassword#2026',
    });

    const authB = await registerAndVerifyOwner(server, {
      fullName: 'سارة الشافعي',
      email: 'owner.phase2.b@example.com',
      password: 'StrongPassword#2026',
    });

    // 2. Upload real PDF contract to S3 & reject spoofed PDF
    await request(server)
      .post('/api/v1/attachments/upload')
      .set('Authorization', authA)
      .field('entityType', 'LEASE')
      .attach('file', Buffer.from('not-a-real-pdf', 'utf-8'), 'spoofed.pdf')
      .expect(400);

    const validPdfBuffer = Buffer.from(
      '%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF',
      'ascii',
    );
    const uploadRes = await request(server)
      .post('/api/v1/attachments/upload')
      .set('Authorization', authA)
      .field('entityType', 'LEASE')
      .attach('file', validPdfBuffer, 'maadi-lease-contract.pdf')
      .expect(201);

    const attachmentId: string = uploadRes.body.id;
    expect(uploadRes.body.mimeType).toBe('application/pdf');
    expect(uploadRes.body.downloadUrl).toContain('maadi-lease-contract.pdf');

    // Cross-owner download URL request must fail with 404
    await request(server)
      .get(`/api/v1/attachments/${attachmentId}/download-url`)
      .set('Authorization', authB)
      .expect(404);

    // 3. Create Property, 2 Units, and Tenant
    const propRes = await request(server)
      .post('/api/v1/properties')
      .set('Authorization', authA)
      .send({
        name: 'عمارة الزمالك',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '10 شارع حسن صبري',
        city: 'القاهرة',
        district: 'الزمالك',
      })
      .expect(201);
    const propertyId: string = propRes.body.id;

    const unit1Res = await request(server)
      .post('/api/v1/units')
      .set('Authorization', authA)
      .send({
        propertyId,
        unitNumber: 'شقة 1',
        unitType: 'APARTMENT',
      })
      .expect(201);
    const unit1Id: string = unit1Res.body.id;

    const unit2Res = await request(server)
      .post('/api/v1/units')
      .set('Authorization', authA)
      .send({
        propertyId,
        unitNumber: 'شقة 2',
        unitType: 'APARTMENT',
      })
      .expect(201);
    const unit2Id: string = unit2Res.body.id;

    const tenantRes = await request(server)
      .post('/api/v1/tenants')
      .set('Authorization', authA)
      .send({
        fullName: 'د. نهى كمال',
        phone: '01098765432',
      })
      .expect(201);
    const tenantId: string = tenantRes.body.id;

    // 4. Create ACTIVE lease with dueDay = 31 (Sep 2026 .. Aug 2027)
    const createLeaseRes = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', authA)
      .send({
        propertyId,
        unitId: unit1Id,
        tenantId,
        startDate: '2026-09-01',
        endDate: '2027-08-31',
        monthlyRent: 18000,
        dueDay: 31,
        securityDeposit: 36000,
        contractAttachmentId: attachmentId,
        status: 'ACTIVE',
      })
      .expect(201);

    const leaseId: string = createLeaseRes.body.id;
    expect(createLeaseRes.body.rentSchedules).toHaveLength(12);
    // Verify Sep 30 and Feb 28 month-end clamping
    expect(createLeaseRes.body.rentSchedules[0].dueDate).toBe('2026-09-30');
    expect(createLeaseRes.body.rentSchedules[1].dueDate).toBe('2026-10-31');
    expect(createLeaseRes.body.rentSchedules[5].dueDate).toBe('2027-02-28');

    // Idempotent re-generation creates 0 duplicate rows
    const regenRes = await request(server)
      .post(`/api/v1/rent-schedules/leases/${leaseId}/generate`)
      .set('Authorization', authA)
      .expect(200);
    expect(regenRes.body.createdCount).toBe(0);

    // 5. Reject overlapping ACTIVE lease on same unit (409)
    await request(server)
      .post('/api/v1/leases')
      .set('Authorization', authA)
      .send({
        propertyId,
        unitId: unit1Id,
        tenantId,
        startDate: '2027-01-01',
        endDate: '2027-12-31',
        monthlyRent: 19000,
        dueDay: 5,
        status: 'ACTIVE',
      })
      .expect(409);

    // 6. DRAFT lease on unit2 generates 0 schedules until activated
    const draftRes = await request(server)
      .post('/api/v1/leases')
      .set('Authorization', authA)
      .send({
        propertyId,
        unitId: unit2Id,
        tenantId,
        startDate: '2027-01-01',
        endDate: '2027-06-30',
        monthlyRent: 15000,
        dueDay: 5,
        status: 'DRAFT',
      })
      .expect(201);
    expect(draftRes.body.rentSchedules).toHaveLength(0);

    const activatedDraft = await request(server)
      .post(`/api/v1/leases/${draftRes.body.id}/activate`)
      .set('Authorization', authA)
      .expect(200);
    expect(activatedDraft.body.status).toBe('ACTIVE');
    expect(activatedDraft.body.rentSchedules).toHaveLength(6);

    // 7. Block unreasoned direct rent edit on clean ACTIVE lease (400), apply explicit RentAmendment,
    //    then verify contractual terms are locked against direct overwrite (409)
    await request(server)
      .patch(`/api/v1/leases/${leaseId}`)
      .set('Authorization', authA)
      .send({ monthlyRent: 21000 })
      .expect(400);

    const amendedRes = await request(server)
      .post(`/api/v1/leases/${leaseId}/amend-rent`)
      .set('Authorization', authA)
      .send({
        effectiveFromPeriodStart: '2027-03-01',
        newRent: 21000,
        reason: 'زيادة نصف سنوية متفق عليها بملحق عقد',
      })
      .expect(200);

    await request(server)
      .patch(`/api/v1/leases/${leaseId}`)
      .set('Authorization', authA)
      .send({ monthlyRent: 22000, reason: 'محاولة تعديل مباشر بعد الملحق' })
      .expect(409);

    expect(amendedRes.body.monthlyRent).toBe('21000.00');
    expect(amendedRes.body.rentAmendments).toHaveLength(1);
    // Sep 2026..Feb 2027 preserved at 18000.00; Mar 2027..Aug 2027 updated to 21000.00
    expect(amendedRes.body.rentSchedules[0].amountDue).toBe('18000.00');
    expect(amendedRes.body.rentSchedules[5].amountDue).toBe('18000.00');
    expect(amendedRes.body.rentSchedules[6].amountDue).toBe('21000.00');
    expect(amendedRes.body.rentSchedules[11].amountDue).toBe('21000.00');

    // 8. Security Deposit Ledger: isolated from rental cash flow + prevents over-refund
    await request(server)
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set('Authorization', authA)
      .send({
        type: 'COLLECTION',
        amount: 36000,
        transactionDate: '2026-12-10',
        paymentMethod: 'INSTAPAY',
        referenceNumber: 'IP-DEP-100',
      })
      .expect(201);

    await request(server)
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set('Authorization', authA)
      .send({
        type: 'DEDUCTION',
        amount: 4000,
        transactionDate: '2026-12-11',
        reason: 'صيانة تكييف',
      })
      .expect(201);

    // Over-refund (35000 > 32000 held) must fail with 409
    await request(server)
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set('Authorization', authA)
      .send({
        type: 'REFUND',
        amount: 35000,
        transactionDate: '2026-12-12',
      })
      .expect(409);

    // Verify property collectedRentCurrentMonth is STILL 0.00 (Invariant 5: deposits != rental income)
    const propFinancialRes = await request(server)
      .get(`/api/v1/properties/${propertyId}`)
      .set('Authorization', authA)
      .expect(200);
    expect(
      propFinancialRes.body.financialSummary.collectedRentCurrentMonth,
    ).toBe('0.00');

    // 9. Early Termination voids future unallocated schedules while preserving past periods
    const terminatedRes = await request(server)
      .post(`/api/v1/leases/${leaseId}/terminate`)
      .set('Authorization', authA)
      .send({
        terminatedAt: '2027-02-28',
        reason: 'إخلاء مبكر بالتراضي نهاية فبراير 2027',
      })
      .expect(200);

    expect(terminatedRes.body.status).toBe('TERMINATED');
    const activePeriods = terminatedRes.body.rentSchedules.filter(
      (s: { isVoided: boolean }) => !s.isVoided,
    );
    const voidedPeriods = terminatedRes.body.rentSchedules.filter(
      (s: { isVoided: boolean }) => s.isVoided,
    );
    expect(activePeriods).toHaveLength(6); // Sep 2026 .. Feb 2027
    expect(voidedPeriods).toHaveLength(6); // Mar 2027 .. Aug 2027

    // 10. Cross-owner IDOR isolation on Leases & Rent Schedules
    await request(server)
      .get(`/api/v1/leases/${leaseId}`)
      .set('Authorization', authB)
      .expect(404);

    const schedId = terminatedRes.body.rentSchedules[0].id as string;
    await request(server)
      .patch(`/api/v1/rent-schedules/${schedId}`)
      .set('Authorization', authB)
      .send({ notes: 'IDOR', reason: 'Attempted cross-owner modification' })
      .expect(404);
  });
});
