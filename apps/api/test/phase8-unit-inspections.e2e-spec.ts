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

describe('Phase 8 Unit Inspections — Move-In/Out, Photos, Finalize Lock, Comparison, Deposit Link & Soft-Downgrade (e2e)', () => {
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

  it('executes full move-in -> finalize -> move-out -> comparison -> linked deposit deduction + IDOR + FREE gating', async () => {
    const owner1 = await registerAndLogin('insp.owner1@eirady.eg', 'مالك أول');
    const owner2 = await registerAndLogin('insp.owner2@eirady.eg', 'مالك ثاني');

    const auth1 = { Cookie: `pms_access_token=${owner1.accessToken}` };
    const auth2 = { Cookie: `pms_access_token=${owner2.accessToken}` };

    // 1. Setup property, unit, tenant, and active lease with security deposit
    const propRes = await request(app.getHttpServer())
      .post('/api/v1/properties')
      .set(auth1)
      .send({
        name: 'عمارة التوثيق',
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '15 شارع التحرير',
        city: 'القاهرة',
      })
      .expect(201);

    const unitRes = await request(app.getHttpServer())
      .post('/api/v1/units')
      .set(auth1)
      .send({
        propertyId: propRes.body.id,
        unitNumber: 'شقة 10',
        unitType: 'APARTMENT',
      })
      .expect(201);

    const tenantRes = await request(app.getHttpServer())
      .post('/api/v1/tenants')
      .set(auth1)
      .send({
        fullName: 'محمود فؤاد',
        phone: '01099887766',
      })
      .expect(201);

    const leaseRes = await request(app.getHttpServer())
      .post('/api/v1/leases')
      .set(auth1)
      .send({
        propertyId: propRes.body.id,
        unitId: unitRes.body.id,
        tenantId: tenantRes.body.id,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        monthlyRent: 8000,
        dueDay: 1,
        securityDeposit: 16000,
        status: 'ACTIVE',
      })
      .expect(201);
    const leaseId = leaseRes.body.id as string;

    // Collect security deposit so deductions are eligible
    await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set(auth1)
      .send({
        type: 'COLLECTION',
        amount: 16000,
        transactionDate: '2026-01-01',
        paymentMethod: 'INSTAPAY',
      })
      .expect(201);

    // 2. Create MOVE_IN inspection -> seeds 9 default Arabic items
    const moveInRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({
        type: 'MOVE_IN',
        inspectedAt: '2026-01-01',
        electricityMeter: 1000,
        waterMeter: 200,
        gasMeter: 50,
        keysCount: 3,
      })
      .expect(201);

    const moveInId = moveInRes.body.id as string;
    expect(moveInRes.body.status).toBe('DRAFT');
    expect(moveInRes.body.items).toHaveLength(9);

    // Add a custom appliance item
    const wallsItem = moveInRes.body.items.find(
      (i: { areaKey: string }) => i.areaKey === 'WALLS_PAINT',
    );
    const upsertRes = await request(app.getHttpServer())
      .put(`/api/v1/inspections/${moveInId}/items`)
      .set(auth1)
      .send({
        items: [
          ...moveInRes.body.items.map(
            (item: {
              areaKey: string;
              label: string;
              condition: string;
              notes: string | null;
              sortOrder: number;
            }) => ({
              areaKey: item.areaKey,
              label: item.label,
              condition: item.condition,
              notes: item.notes,
              sortOrder: item.sortOrder,
            }),
          ),
          {
            areaKey: 'CUSTOM_FRIDGE',
            label: 'ثلاجة شارب 18 قدم',
            condition: 'GOOD',
            notes: 'جديدة بالضمان',
            sortOrder: 9,
          },
        ],
      })
      .expect(200);
    expect(upsertRes.body.items).toHaveLength(10);

    // Upload an INSPECTION PNG photo and attach it to WALLS_PAINT
    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/attachments/upload')
      .set(auth1)
      .field('entityType', 'INSPECTION')
      .attach('file', VALID_PNG_BUFFER, {
        filename: 'walls-before.png',
        contentType: 'image/png',
      })
      .expect(201);
    const photoId = uploadRes.body.id as string;

    const attachRes = await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/photos`)
      .set(auth1)
      .send({
        attachmentId: photoId,
        inspectionItemId: wallsItem.id,
      })
      .expect(201);
    expect(attachRes.body.photosCount).toBe(1);

    // 3. Finalize MOVE_IN -> immutable lock
    const finalMoveIn = await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/finalize`)
      .set(auth1)
      .expect(201);
    expect(finalMoveIn.body.status).toBe('FINALIZED');
    expect(finalMoveIn.body.finalizedAt).toBeTruthy();

    // Mutating finalized inspection or deleting its photo must return 409
    await request(app.getHttpServer())
      .patch(`/api/v1/inspections/${moveInId}`)
      .set(auth1)
      .send({ keysCount: 2 })
      .expect(409);

    await request(app.getHttpServer())
      .delete(`/api/v1/attachments/${photoId}`)
      .set(auth1)
      .expect(409);

    // Cross-owner IDOR must return 404
    await request(app.getHttpServer())
      .get(`/api/v1/inspections/${moveInId}`)
      .set(auth2)
      .expect(404);

    // 4. Create MOVE_OUT -> clones all 10 items including CUSTOM_FRIDGE!
    const moveOutRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({
        type: 'MOVE_OUT',
        inspectedAt: '2026-12-30',
        electricityMeter: 1450.5,
        waterMeter: 245,
        gasMeter: 80,
        keysCount: 2,
      })
      .expect(201);
    const moveOutId = moveOutRes.body.id as string;
    expect(moveOutRes.body.items).toHaveLength(10);
    expect(
      moveOutRes.body.items.some(
        (i: { areaKey: string }) => i.areaKey === 'CUSTOM_FRIDGE',
      ),
    ).toBe(true);

    // Mark WALLS_PAINT as DAMAGED (with repair cost 1500) and CUSTOM_FRIDGE as MISSING (with repair cost 1000)
    await request(app.getHttpServer())
      .put(`/api/v1/inspections/${moveOutId}/items`)
      .set(auth1)
      .send({
        items: moveOutRes.body.items.map(
          (item: {
            areaKey: string;
            label: string;
            condition: string;
            sortOrder: number;
          }) => ({
            areaKey: item.areaKey,
            label: item.label,
            condition:
              item.areaKey === 'WALLS_PAINT'
                ? 'DAMAGED'
                : item.areaKey === 'CUSTOM_FRIDGE'
                  ? 'MISSING'
                  : 'GOOD',
            notes: item.areaKey === 'WALLS_PAINT' ? 'تحتاج إعادة دهان' : null,
            quantity: item.areaKey === 'CUSTOM_FRIDGE' ? 1 : null,
            room: item.areaKey === 'CUSTOM_FRIDGE' ? 'المطبخ' : null,
            estimatedRepairCost:
              item.areaKey === 'WALLS_PAINT'
                ? 1500
                : item.areaKey === 'CUSTOM_FRIDGE'
                  ? 1000
                  : null,
            sortOrder: item.sortOrder,
          }),
        ),
      })
      .expect(200);

    // Attempting to link deposit deduction to DRAFT move-out must fail with 409
    await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set(auth1)
      .send({
        type: 'DEDUCTION',
        amount: 2500,
        transactionDate: '2026-12-30',
        reason: 'خصم دهانات',
        sourceInspectionId: moveOutId,
      })
      .expect(409);

    // Finalize MOVE_OUT
    await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveOutId}/finalize`)
      .set(auth1)
      .expect(201);

    // 4b. Reopen finalized MOVE_IN with audit reason -> verify revision 2, block delete, re-finalize, append addendum
    const reopenedMoveIn = await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/reopen`)
      .set(auth1)
      .send({ reason: 'Correction of water meter reading typo' })
      .expect(201);
    expect(reopenedMoveIn.body.status).toBe('DRAFT');
    expect(reopenedMoveIn.body.revisionNumber).toBe(2);
    expect(reopenedMoveIn.body.originalFinalizedAt).toBeTruthy();
    expect(reopenedMoveIn.body.lastReopenReason).toBe(
      'Correction of water meter reading typo',
    );

    // Previously finalized (reopened) inspection must NEVER be hard-deleted (409)
    await request(app.getHttpServer())
      .delete(`/api/v1/inspections/${moveInId}`)
      .set(auth1)
      .expect(409);

    // Re-finalize MOVE_IN and append an immutable post-finalization addendum
    await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/finalize`)
      .set(auth1)
      .expect(201);

    const addendumRes = await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/addendums`)
      .set(auth1)
      .send({
        note: 'Tenant reported bedroom AC remote missing within 48 hours of handover.',
      })
      .expect(201);
    expect(addendumRes.body.addendums).toHaveLength(1);
    expect(addendumRes.body.addendums[0].note).toContain('AC remote');

    // 5. Verify side-by-side comparison endpoint including repair cost sum & suggested deduction amount
    const compareRes = await request(app.getHttpServer())
      .get(`/api/v1/leases/${leaseId}/inspections/comparison`)
      .set(auth1)
      .expect(200);
    expect(compareRes.body.worsenedCount).toBe(2);
    expect(compareRes.body.totalEstimatedRepairCost).toBe('2500.00');
    expect(compareRes.body.suggestedDeductionAmount).toBe('2500.00');
    expect(compareRes.body.meters.electricity.delta).toBe('450.50');
    expect(compareRes.body.keysDelta).toEqual({
      moveIn: 3,
      moveOut: 2,
      delta: -1,
    });
    expect(compareRes.body.suggestedDeductionReasonAr).toContain('ثلاجة شارب');

    // 6. Link security deposit DEDUCTION to FINALIZED MOVE_OUT
    const deductRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/deposits`)
      .set(auth1)
      .send({
        type: 'DEDUCTION',
        amount: 2500,
        transactionDate: '2026-12-30',
        reason: compareRes.body.suggestedDeductionReasonAr,
        sourceInspectionId: moveOutId,
      })
      .expect(201);

    const linkedTx = deductRes.body.depositTransactions.find(
      (dt: { sourceInspectionId: string | null }) =>
        dt.sourceInspectionId === moveOutId,
    );
    expect(linkedTx).toBeDefined();
    expect(deductRes.body.depositSummary.heldBalance).toBe('13500.00');

    // Reopening MOVE_OUT after a posted deposit deduction is linked must fail with 409
    await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveOutId}/reopen`)
      .set(auth1)
      .send({ reason: 'Attempt reopen after posted deduction' })
      .expect(409);

    // Appending an addendum to MOVE_OUT is still allowed even after posted deduction
    const moveOutAddendumRes = await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveOutId}/addendums`)
      .set(auth1)
      .send({ note: 'Contractor invoice received for repainting.' })
      .expect(201);
    expect(moveOutAddendumRes.body.addendums).toHaveLength(1);

    // 6b. Milestone 2D: Generate share link on finalized MOVE_IN -> public review -> tenant digital sign-off -> notification -> reopen blocked -> revoke link
    const shareRes = await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/share`)
      .set(auth1)
      .send({ expiresInDays: 14 })
      .expect(201);
    const shareToken = shareRes.body.shareToken as string;
    expect(shareToken).toBeTruthy();

    // Unauthenticated public GET must work and NEVER leak financial fields
    const publicViewRes = await request(app.getHttpServer())
      .get(`/api/v1/public/inspections/${shareToken}`)
      .expect(200);
    expect(publicViewRes.body.unitNumber).toBeTruthy();
    expect(publicViewRes.body.items).toHaveLength(10);
    expect(publicViewRes.body.heldDepositBalance).toBeUndefined();
    expect(publicViewRes.body.monthlyRent).toBeUndefined();

    // Tenant submits touch-screen PNG signature publicly (no auth cookie)
    const validSigDataUrl = `data:image/png;base64,${VALID_PNG_BUFFER.toString('base64')}`;
    const ackRes = await request(app.getHttpServer())
      .post(`/api/v1/public/inspections/${shareToken}/acknowledge`)
      .send({
        signerName: 'محمود المستأجر',
        comment: 'أقر باستلام الوحدة بالحالة الموضحة',
        signatureDataUrl: validSigDataUrl,
      })
      .expect(200);
    expect(ackRes.body.tenantSignedAt).toBeTruthy();
    expect(ackRes.body.tenantSignerName).toBe('محمود المستأجر');
    expect(ackRes.body.tenantSignatureUrl).toBeTruthy();

    // Duplicate sign-off must be rejected (409)
    await request(app.getHttpServer())
      .post(`/api/v1/public/inspections/${shareToken}/acknowledge`)
      .send({
        signerName: 'محمود المستأجر',
        signatureDataUrl: validSigDataUrl,
      })
      .expect(409);

    // Reopening a tenant-signed inspection must be blocked (409)
    await request(app.getHttpServer())
      .post(`/api/v1/inspections/${moveInId}/reopen`)
      .set(auth1)
      .send({ reason: 'Attempt reopen after tenant signed' })
      .expect(409);

    // Landlord received an in-app INSPECTION_TENANT_SIGNED notification
    const notif = await prisma.notification.findFirst({
      where: {
        ownerId: owner1.userId,
        type: 'INSPECTION_TENANT_SIGNED',
        entityId: leaseId,
      },
    });
    expect(notif).not.toBeNull();

    // Revoking share link returns 404 publicly while keeping tenantSignedAt intact
    const revokedRes = await request(app.getHttpServer())
      .delete(`/api/v1/inspections/${moveInId}/share`)
      .set(auth1)
      .expect(200);
    expect(revokedRes.body.shareToken).toBeNull();
    expect(revokedRes.body.tenantSignedAt).toBeTruthy();

    await request(app.getHttpServer())
      .get(`/api/v1/public/inspections/${shareToken}`)
      .expect(404);

    // 6c. Milestone 2E: Unit Checklist Memory on a subsequent lease for the same unit
    await prisma.lease.update({
      where: { id: leaseId },
      data: { status: 'EXPIRED' },
    });
    const lease2Res = await request(app.getHttpServer())
      .post('/api/v1/leases')
      .set(auth1)
      .send({
        propertyId: propRes.body.id,
        unitId: unitRes.body.id,
        tenantId: tenantRes.body.id,
        startDate: '2027-01-01',
        endDate: '2027-12-31',
        monthlyRent: 9000,
        dueDay: 1,
        securityDeposit: 18000,
        status: 'ACTIVE',
      })
      .expect(201);
    const lease2Id = lease2Res.body.id as string;

    const lease2ListRes = await request(app.getHttpServer())
      .get(`/api/v1/leases/${lease2Id}/inspections`)
      .set(auth1)
      .expect(200);
    expect(lease2ListRes.body.previousUnitTemplate).not.toBeNull();
    expect(lease2ListRes.body.previousUnitTemplate.itemsCount).toBe(10);

    const clonedMoveInRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${lease2Id}/inspections`)
      .set(auth1)
      .send({
        type: 'MOVE_IN',
        cloneFromPreviousUnitInspection: true,
        electricityCardBalance: 185.5,
        electricityCardHandedOver: true,
      })
      .expect(201);
    expect(clonedMoveInRes.body.items).toHaveLength(10);
    expect(
      clonedMoveInRes.body.items.some(
        (i: { areaKey: string }) => i.areaKey === 'CUSTOM_FRIDGE',
      ),
    ).toBe(true);
    expect(
      clonedMoveInRes.body.items.every(
        (i: { condition: string; notes: string | null }) =>
          i.condition === 'GOOD' && i.notes === null,
      ),
    ).toBe(true);
    expect(clonedMoveInRes.body.electricityCardBalance).toBe('185.50');
    expect(clonedMoveInRes.body.electricityCardHandedOver).toBe(true);

    // 7. Downgrade Owner 1 to FREE -> mutations blocked (402), reads stay accessible (200)
    await prisma.subscription.update({
      where: { ownerId: owner1.userId },
      data: {
        plan: 'FREE',
        status: 'EXPIRED',
        trialEndsAt: new Date(Date.now() - 86_400_000),
      },
    });

    const freeWriteRes = await request(app.getHttpServer())
      .post(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .send({ type: 'MOVE_IN' })
      .expect(402);
    expect(freeWriteRes.body.code).toBe('FEATURE_NOT_IN_PLAN');
    expect(freeWriteRes.body.entitlement?.feature).toBe('unitInspections');
    expect(freeWriteRes.body.entitlement?.requiredPlan).toBe('STARTER');

    // Soft-downgrade read continuity: existing records remain fully readable
    await request(app.getHttpServer())
      .get(`/api/v1/leases/${leaseId}/inspections`)
      .set(auth1)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/v1/leases/${leaseId}/inspections/comparison`)
      .set(auth1)
      .expect(200);
  });
});
