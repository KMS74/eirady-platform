import { INestApplication } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { AuthErrorCode } from "@pms/shared";
import { Prisma } from "@prisma/client";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { configureNestApp } from "../src/app.setup";
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
} from "../src/common/utils/date.utils";
import { PrismaService } from "../src/database/prisma.service";
import { MockMailTransport } from "../src/modules/mail/transports/mock-mail.transport";

function extractCookieValue(
  setCookieHeader: string[] | string | undefined,
  cookieName: string,
): string | undefined {
  if (!setCookieHeader) {
    return undefined;
  }
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader];
  for (const item of list) {
    if (item.startsWith(`${cookieName}=`)) {
      const valuePart = item.split(";")[0];
      return valuePart ? valuePart.slice(cookieName.length + 1) : undefined;
    }
  }
  return undefined;
}

function extractVerificationTokenFromMail(text: string): string {
  const match = text.match(/\/verify-email\?token=([^\s"'<>]+)/);
  if (!match?.[1]) {
    throw new Error("Verification token URL not found in mock email");
  }
  return decodeURIComponent(match[1]);
}

describe("Phase 1 Foundation & Data Isolation (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mockMail: MockMailTransport;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.MAIL_PROVIDER = "mock";
    process.env.DATABASE_URL =
      process.env.TEST_DATABASE_URL ??
      "postgresql://pms_user:pms_dev_password@localhost:5433/pms_test?schema=public";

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

  it("GET /api/v1/health reports database connectivity", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/health")
      .expect(200);

    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBe("connected");
  });

  it("enforces full auth lifecycle, derived occupancy, PostgreSQL btree_gist overlap exclusion, and strict cross-owner isolation", async () => {
    const server = app.getHttpServer();

    // 1. Register Landlord A (defaults to Arabic & Africa/Cairo) -> strict email verification required
    const regA = await request(server)
      .post("/api/v1/auth/register")
      .send({
        fullName: "أحمد المنشاوي",
        email: "LandlordA@Example.com",
        phone: "+201001112233",
        password: "StrongPassword#2026",
      })
      .expect(201);

    expect(regA.body.user.email).toBe("landlorda@example.com");
    expect(regA.body.user.emailVerifiedAt).toBeNull();
    expect(regA.body.user.preferredLanguage).toBe("ar");
    expect(regA.body.user.timezone).toBe("Africa/Cairo");
    expect(regA.body.user.passwordHash).toBeUndefined();
    expect(regA.body.verificationRequired).toBe(true);
    expect(
      extractCookieValue(regA.headers["set-cookie"], "pms_access_token"),
    ).toBeUndefined();
    expect(
      extractCookieValue(regA.headers["set-cookie"], "pms_refresh_token"),
    ).toBeUndefined();

    const ownerAId: string = regA.body.user.id;
    const mailA1 = mockMail.findLatestByRecipient("landlorda@example.com");
    expect(mailA1).toBeDefined();
    expect(mailA1!.subject).toContain("تأكيد بريدك الإلكتروني");
    const tokenA1 = extractVerificationTokenFromMail(mailA1!.text);

    // Wrong password returns 401 even before email verification
    await request(server)
      .post("/api/v1/auth/login")
      .send({
        email: "landlorda@example.com",
        password: "WrongPassword#2026",
      })
      .expect(401);

    // Valid password while unverified is blocked with 403 EMAIL_NOT_VERIFIED
    const unverifiedLogin = await request(server)
      .post("/api/v1/auth/login")
      .send({
        email: "landlorda@example.com",
        password: "StrongPassword#2026",
      })
      .expect(403);
    expect(unverifiedLogin.body.code).toBe(AuthErrorCode.EMAIL_NOT_VERIFIED);

    // Resend within cooldown & for non-existent email return neutral 200 without sending extra mail
    const outboxCountBefore = mockMail.getOutbox().length;
    await request(server)
      .post("/api/v1/auth/resend-verification")
      .send({ email: "landlorda@example.com" })
      .expect(200);
    await request(server)
      .post("/api/v1/auth/resend-verification")
      .send({ email: "nonexistent@example.com" })
      .expect(200);
    expect(mockMail.getOutbox().length).toBe(outboxCountBefore);

    // Once cooldown elapses, resend rotates the token and invalidates the old link
    await prisma.emailVerificationToken.updateMany({
      where: { userId: ownerAId },
      data: { createdAt: new Date(Date.now() - 120_000) },
    });
    await request(server)
      .post("/api/v1/auth/resend-verification")
      .send({ email: "landlorda@example.com" })
      .expect(200);
    expect(mockMail.getOutbox().length).toBe(outboxCountBefore + 1);

    const mailA2 = mockMail.findLatestByRecipient("landlorda@example.com");
    const tokenA2 = extractVerificationTokenFromMail(mailA2!.text);
    expect(tokenA2).not.toBe(tokenA1);

    // Superseded tokenA1 is rejected
    const staleVerify = await request(server)
      .post("/api/v1/auth/verify-email")
      .send({ token: tokenA1 })
      .expect(400);
    expect(staleVerify.body.code).toBe(
      AuthErrorCode.VERIFICATION_TOKEN_INVALID,
    );

    // Valid tokenA2 verifies email and sets HttpOnly session cookies
    const verifyA = await request(server)
      .post("/api/v1/auth/verify-email")
      .send({ token: tokenA2 })
      .expect(200);
    expect(verifyA.body.verified).toBe(true);
    expect(verifyA.body.user.emailVerifiedAt).toBeTruthy();

    const welcomeMailA = mockMail.findLatestByRecipient(
      "landlorda@example.com",
    );
    expect(welcomeMailA).toBeDefined();
    expect(welcomeMailA!.subject).toContain("مرحباً بك في إيرادي");
    expect(welcomeMailA!.text).toContain("/dashboard");

    const accessCookieA = extractCookieValue(
      verifyA.headers["set-cookie"],
      "pms_access_token",
    );
    const refreshCookieA = extractCookieValue(
      verifyA.headers["set-cookie"],
      "pms_refresh_token",
    );
    expect(accessCookieA).toBeDefined();
    expect(refreshCookieA).toBeDefined();

    // Replaying an already-used token is rejected without issuing cookies
    const replayVerify = await request(server)
      .post("/api/v1/auth/verify-email")
      .send({ token: tokenA2 })
      .expect(400);
    expect(replayVerify.body.code).toBe(
      AuthErrorCode.VERIFICATION_TOKEN_ALREADY_USED,
    );
    expect(
      extractCookieValue(
        replayVerify.headers["set-cookie"],
        "pms_access_token",
      ),
    ).toBeUndefined();

    // Duplicate registration for verified email must fail with 409
    await request(server)
      .post("/api/v1/auth/register")
      .send({
        fullName: "Duplicate",
        email: "landlorda@example.com",
        password: "StrongPassword#2026",
      })
      .expect(409);

    // 2. Rotate refresh token and verify replay detection
    const rotated = await request(server)
      .post("/api/v1/auth/refresh")
      .set("Cookie", [`pms_refresh_token=${refreshCookieA}`])
      .expect(200);

    const newRefreshA = extractCookieValue(
      rotated.headers["set-cookie"],
      "pms_refresh_token",
    );
    expect(newRefreshA).toBeDefined();
    expect(newRefreshA).not.toBe(refreshCookieA);

    // Replaying the old refresh token revokes the entire token family
    await request(server)
      .post("/api/v1/auth/refresh")
      .set("Cookie", [`pms_refresh_token=${refreshCookieA}`])
      .expect(401);

    // Even the rotated refresh token is now revoked due to replay detection
    await request(server)
      .post("/api/v1/auth/refresh")
      .set("Cookie", [`pms_refresh_token=${newRefreshA}`])
      .expect(401);

    // Re-login cleanly as Landlord A
    const loginA = await request(server)
      .post("/api/v1/auth/login")
      .send({
        email: "landlorda@example.com",
        password: "StrongPassword#2026",
      })
      .expect(200);

    const tokenA = extractCookieValue(
      loginA.headers["set-cookie"],
      "pms_access_token",
    )!;
    const authHeaderA = `Bearer ${tokenA}`;

    // 3. Create Property, Units, and Tenant for Landlord A
    const propRes = await request(server)
      .post("/api/v1/properties")
      .set("Authorization", authHeaderA)
      .send({
        name: "عمارة النيل - المعادي",
        propertyType: "RESIDENTIAL_BUILDING",
        address: "15 شارع 9، المعادي",
        city: "القاهرة",
        district: "المعادي",
      })
      .expect(201);

    const propertyAId: string = propRes.body.id;
    expect(propRes.body.totalUnitsCount).toBe(0);

    const unit1Res = await request(server)
      .post("/api/v1/units")
      .set("Authorization", authHeaderA)
      .send({
        propertyId: propertyAId,
        unitNumber: "شقة 101",
        floor: "1",
        unitType: "APARTMENT",
        areaSqm: 140,
      })
      .expect(201);

    const unit1Id: string = unit1Res.body.id;
    expect(unit1Res.body.occupancyStatus).toBe("VACANT");

    await request(server)
      .post("/api/v1/units")
      .set("Authorization", authHeaderA)
      .send({
        propertyId: propertyAId,
        unitNumber: "محل 1",
        floor: "أرضي",
        unitType: "SHOP",
        areaSqm: 55,
      })
      .expect(201);

    // Duplicate unit number in same property must return 409
    await request(server)
      .post("/api/v1/units")
      .set("Authorization", authHeaderA)
      .send({
        propertyId: propertyAId,
        unitNumber: "شقة 101",
        unitType: "APARTMENT",
      })
      .expect(409);

    const tenantRes = await request(server)
      .post("/api/v1/tenants")
      .set("Authorization", authHeaderA)
      .send({
        fullName: "محمد عبد الرحمن",
        phone: "01012345678",
        email: "mohamed@example.com",
      })
      .expect(201);

    const tenantAId: string = tenantRes.body.id;

    // 4. Verify derived occupancy from an ACTIVE lease and btree_gist overlap constraint
    const todayIso = getTodayIsoInTimezone("Africa/Cairo");
    const year = Number(todayIso.slice(0, 4));
    const startDate = parseIsoDateToUtcMidnight(`${year}-01-01`);
    const endDate = parseIsoDateToUtcMidnight(`${year}-12-31`);

    await prisma.lease.create({
      data: {
        ownerId: ownerAId,
        propertyId: propertyAId,
        unitId: unit1Id,
        tenantId: tenantAId,
        startDate,
        endDate,
        monthlyRent: new Prisma.Decimal("9500.00"),
        dueDay: 5,
        securityDeposit: new Prisma.Decimal("19000.00"),
        currency: "EGP",
        status: "ACTIVE",
      },
    });

    // Attempting an overlapping ACTIVE lease on the same unit must fail at PostgreSQL btree_gist level
    await expect(
      prisma.lease.create({
        data: {
          ownerId: ownerAId,
          propertyId: propertyAId,
          unitId: unit1Id,
          tenantId: tenantAId,
          startDate: parseIsoDateToUtcMidnight(`${year}-06-01`),
          endDate: parseIsoDateToUtcMidnight(`${year + 1}-05-31`),
          monthlyRent: new Prisma.Decimal("10000.00"),
          dueDay: 1,
          securityDeposit: new Prisma.Decimal("0.00"),
          currency: "EGP",
          status: "ACTIVE",
        },
      }),
    ).rejects.toThrow();

    // Property details now report 2 total units, 1 occupied, 1 vacant
    const propDetailRes = await request(server)
      .get(`/api/v1/properties/${propertyAId}`)
      .set("Authorization", authHeaderA)
      .expect(200);

    expect(propDetailRes.body.totalUnitsCount).toBe(2);
    expect(propDetailRes.body.occupiedUnitsCount).toBe(1);
    expect(propDetailRes.body.vacantUnitsCount).toBe(1);

    // Archiving a property with an active lease is blocked with 409
    await request(server)
      .post(`/api/v1/properties/${propertyAId}/archive`)
      .set("Authorization", authHeaderA)
      .expect(409);

    // 5. Register Landlord B, verify expired-token check, then verify fresh token & check cross-owner isolation
    const regB = await request(server)
      .post("/api/v1/auth/register")
      .send({
        fullName: "سارة حسن",
        email: "landlordb@example.com",
        password: "StrongPassword#2026",
      })
      .expect(201);

    const ownerBId: string = regB.body.user.id;
    const mailB1 = mockMail.findLatestByRecipient("landlordb@example.com");
    const expiredTokenB = extractVerificationTokenFromMail(mailB1!.text);

    await prisma.emailVerificationToken.updateMany({
      where: { userId: ownerBId },
      data: {
        expiresAt: new Date(Date.now() - 10_000),
        createdAt: new Date(Date.now() - 120_000),
      },
    });
    const expiredRes = await request(server)
      .post("/api/v1/auth/verify-email")
      .send({ token: expiredTokenB })
      .expect(400);
    expect(expiredRes.body.code).toBe(AuthErrorCode.VERIFICATION_TOKEN_EXPIRED);

    await request(server)
      .post("/api/v1/auth/resend-verification")
      .send({ email: "landlordb@example.com" })
      .expect(200);
    const mailB2 = mockMail.findLatestByRecipient("landlordb@example.com");
    const tokenBLink = extractVerificationTokenFromMail(mailB2!.text);
    const verifyB = await request(server)
      .post("/api/v1/auth/verify-email")
      .send({ token: tokenBLink })
      .expect(200);

    const tokenB = extractCookieValue(
      verifyB.headers["set-cookie"],
      "pms_access_token",
    )!;
    const authHeaderB = `Bearer ${tokenB}`;

    const propsB = await request(server)
      .get("/api/v1/properties")
      .set("Authorization", authHeaderB)
      .expect(200);
    expect(propsB.body.data).toHaveLength(0);

    await request(server)
      .get(`/api/v1/properties/${propertyAId}`)
      .set("Authorization", authHeaderB)
      .expect(404);

    await request(server)
      .patch(`/api/v1/units/${unit1Id}`)
      .set("Authorization", authHeaderB)
      .send({ notes: "IDOR attempt" })
      .expect(404);

    await request(server)
      .get(`/api/v1/tenants/${tenantAId}`)
      .set("Authorization", authHeaderB)
      .expect(404);

    await request(server)
      .post("/api/v1/units")
      .set("Authorization", authHeaderB)
      .send({
        propertyId: propertyAId,
        unitNumber: "IDOR-Unit",
        unitType: "APARTMENT",
      })
      .expect(404);

    // Verify PostgreSQL composite FK blocks cross-owner linking even if service checks were bypassed
    await expect(
      prisma.unit.create({
        data: {
          ownerId: ownerBId,
          propertyId: propertyAId,
          unitNumber: "RAW-CROSS-OWNER",
          unitType: "APARTMENT",
        },
      }),
    ).rejects.toThrow();
  });
});
