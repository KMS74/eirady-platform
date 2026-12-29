import {
  AuditAction,
  BillingInterval,
  BillingInvoiceStatus,
  CostBearer,
  DepositTransactionType,
  ExpenseCategory,
  InspectionStatus,
  InspectionType,
  ItemCondition,
  LeaseStatus,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  PaymentMethod,
  PlanCode,
  Prisma,
  PrismaClient,
  PropertyStatus,
  PropertyType,
  RentEscalationType,
  RentRoundingMode,
  SubscriptionStatus,
  TransactionStatus,
  UnitAdministrativeStatus,
  UnitType,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const LEGACY_DEMO_EMAILS = [
  'ahmed.mansour@eirady.eg',
  'sara.elshafei@eirady.eg',
];

const DEMO_PRIMARY_EMAIL = 'karim.hassan@eirady.eg';
const DEMO_SECONDARY_EMAIL = 'nadia.farouk@eirady.eg';
const DEMO_PASSWORD = 'Password#2026';

function utcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

function daysInUtcMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function formatUtcIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addMonthsAnchored(
  anchorYear: number,
  anchorMonth1Based: number,
  anchorDay: number,
  monthsToAdd: number,
): Date {
  const zeroBasedTotal = anchorMonth1Based - 1 + monthsToAdd;
  const targetYear = anchorYear + Math.floor(zeroBasedTotal / 12);
  const targetMonth1Based = (zeroBasedTotal % 12) + 1;
  const clampedDay = Math.min(
    anchorDay,
    daysInUtcMonth(targetYear, targetMonth1Based),
  );
  return new Date(Date.UTC(targetYear, targetMonth1Based - 1, clampedDay));
}

function generateMonthlyPeriods(
  startIso: string,
  endIso: string,
  dueDay: number,
): Array<{ periodStart: Date; periodEnd: Date; dueDate: Date }> {
  const [sy, sm, sd] = startIso.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const leaseEnd = utcDate(endIso);
  const periods: Array<{ periodStart: Date; periodEnd: Date; dueDate: Date }> =
    [];

  for (let k = 0; k < 240; k += 1) {
    const periodStart = addMonthsAnchored(sy, sm, sd, k);
    if (periodStart.getTime() > leaseEnd.getTime()) {
      break;
    }

    const nextStart = addMonthsAnchored(sy, sm, sd, k + 1);
    const naturalEnd = new Date(nextStart.getTime() - 24 * 60 * 60 * 1000);
    const periodEnd =
      naturalEnd.getTime() <= leaseEnd.getTime() ? naturalEnd : leaseEnd;

    const pYear = periodStart.getUTCFullYear();
    const pMonth = periodStart.getUTCMonth() + 1;
    const candidateStartMonth = new Date(
      Date.UTC(
        pYear,
        pMonth - 1,
        Math.min(dueDay, daysInUtcMonth(pYear, pMonth)),
      ),
    );

    let dueDate: Date;
    if (candidateStartMonth.getTime() >= periodStart.getTime()) {
      dueDate =
        candidateStartMonth.getTime() <= periodEnd.getTime()
          ? candidateStartMonth
          : periodEnd;
    } else {
      const eYear = periodEnd.getUTCFullYear();
      const eMonth = periodEnd.getUTCMonth() + 1;
      const candidateEndMonth = new Date(
        Date.UTC(
          eYear,
          eMonth - 1,
          Math.min(dueDay, daysInUtcMonth(eYear, eMonth)),
        ),
      );
      dueDate =
        candidateEndMonth.getTime() >= periodStart.getTime() &&
        candidateEndMonth.getTime() <= periodEnd.getTime()
          ? candidateEndMonth
          : periodStart;
    }

    periods.push({ periodStart, periodEnd, dueDate });
  }

  return periods;
}

async function clearOwnerData(ownerId: string): Promise<void> {
  await prisma.auditLog.deleteMany({ where: { ownerId } });
  await prisma.notification.deleteMany({ where: { ownerId } });
  await prisma.paymentAllocation.deleteMany({ where: { ownerId } });
  await prisma.maintenanceRequest.deleteMany({ where: { ownerId } });
  await prisma.payment.deleteMany({ where: { ownerId } });
  await prisma.depositTransaction.deleteMany({ where: { ownerId } });
  await prisma.inspectionAddendum.deleteMany({ where: { ownerId } });
  await prisma.inspectionItem.deleteMany({ where: { ownerId } });
  await prisma.unitInspection.deleteMany({ where: { ownerId } });
  await prisma.rentSchedule.deleteMany({ where: { ownerId } });
  await prisma.rentAmendment.deleteMany({ where: { ownerId } });
  await prisma.expense.deleteMany({ where: { ownerId } });
  await prisma.lease.deleteMany({ where: { ownerId } });
  await prisma.attachment.deleteMany({ where: { ownerId } });
  await prisma.unit.deleteMany({ where: { ownerId } });
  await prisma.tenant.deleteMany({ where: { ownerId } });
  await prisma.property.deleteMany({ where: { ownerId } });
  await prisma.billingInvoice.deleteMany({ where: { ownerId } });
  await prisma.subscription.deleteMany({ where: { ownerId } });
  await prisma.trialExtensionRequest.deleteMany({ where: { ownerId } });
  await prisma.emailDispatch.deleteMany({ where: { ownerId } });
  await prisma.passwordResetToken.deleteMany({ where: { userId: ownerId } });
  await prisma.emailVerificationToken.deleteMany({ where: { userId: ownerId } });
  await prisma.refreshToken.deleteMany({ where: { userId: ownerId } });
}

async function removeLegacyAccounts(): Promise<void> {
  const legacyUsers = await prisma.user.findMany({
    where: { email: { in: LEGACY_DEMO_EMAILS } },
    select: { id: true, email: true },
  });

  for (const user of legacyUsers) {
    await clearOwnerData(user.id);
    await prisma.user.delete({ where: { id: user.id } });
  }
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production environment');
  }

  // Remove old legacy demo accounts so only the two practical accounts exist
  await removeLegacyAccounts();

  const passwordHash = await argon2.hash(DEMO_PASSWORD, {
    type: argon2.argon2id,
  });
  const verifiedAt = new Date();

  // 1. Upsert Account 1 (Cairo Residential & Mixed-Use — Active PRO)
  const karimOwner = await prisma.user.upsert({
    where: { email: DEMO_PRIMARY_EMAIL },
    update: {
      emailVerifiedAt: verifiedAt,
      fullName: 'Karim Hassan',
      businessName: 'Karim Residential Properties',
      phone: '+201002345678',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
      passwordHash,
    },
    create: {
      email: DEMO_PRIMARY_EMAIL,
      emailVerifiedAt: verifiedAt,
      passwordHash,
      fullName: 'Karim Hassan',
      businessName: 'Karim Residential Properties',
      phone: '+201002345678',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
    },
  });

  // 2. Upsert Account 2 (Commercial Offices & Coastal Villas — PRO Trialing)
  const nadiaOwner = await prisma.user.upsert({
    where: { email: DEMO_SECONDARY_EMAIL },
    update: {
      emailVerifiedAt: verifiedAt,
      fullName: 'Nadia Farouk',
      businessName: 'Farouk Commercial & Coastal Estates',
      phone: '+201229876543',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
      passwordHash,
    },
    create: {
      email: DEMO_SECONDARY_EMAIL,
      emailVerifiedAt: verifiedAt,
      passwordHash,
      fullName: 'Nadia Farouk',
      businessName: 'Farouk Commercial & Coastal Estates',
      phone: '+201229876543',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
    },
  });

  await clearOwnerData(karimOwner.id);
  await clearOwnerData(nadiaOwner.id);

  // =========================================================================
  // SUBSCRIPTIONS & BILLING
  // =========================================================================
  const now = new Date();
  const periodStart = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const periodEnd = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);

  const karimSub = await prisma.subscription.create({
    data: {
      ownerId: karimOwner.id,
      plan: PlanCode.PRO,
      interval: BillingInterval.MONTHLY,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      provider: 'paymob',
    },
  });

  await prisma.billingInvoice.create({
    data: {
      ownerId: karimOwner.id,
      subscriptionId: karimSub.id,
      number: 'EIR-2026-000101',
      plan: PlanCode.PRO,
      interval: BillingInterval.MONTHLY,
      listPrice: new Prisma.Decimal('349.00'),
      creditApplied: new Prisma.Decimal('0.00'),
      amount: new Prisma.Decimal('349.00'),
      currency: 'EGP',
      status: BillingInvoiceStatus.PAID,
      provider: 'paymob',
      providerOrderId: 'PM-ORD-100245',
      providerTxnId: 'PM-TXN-884512',
      paymentMethodLabel: 'Visa •••• 4242',
      periodStart,
      periodEnd,
      paidAt: periodStart,
    },
  });

  await prisma.subscription.create({
    data: {
      ownerId: nadiaOwner.id,
      plan: PlanCode.PRO,
      status: SubscriptionStatus.TRIALING,
      trialEndsAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: false,
      provider: 'paymob',
    },
  });

  // =========================================================================
  // ACCOUNT 1: KARIM HASSAN — Cairo Residential & Street-Retail Portfolio
  // (2 Active Properties, 6 Units, 6 Tenants, 6 Leases, Inspections & Maintenance)
  // =========================================================================
  const maadiResidence = await prisma.property.create({
    data: {
      ownerId: karimOwner.id,
      name: 'Maadi Degla Residence',
      propertyType: PropertyType.RESIDENTIAL_BUILDING,
      address: '18 Street 216, Degla, Maadi',
      city: 'Cairo',
      district: 'Maadi',
      description:
        '4-floor residential building with a street-level retail pharmacy near Degla Square.',
      status: PropertyStatus.ACTIVE,
    },
  });

  const newCairoCourtyard = await prisma.property.create({
    data: {
      ownerId: karimOwner.id,
      name: 'Fifth Settlement Courtyard',
      propertyType: PropertyType.MIXED_USE,
      address: 'Plot 44, South Investors District, New Cairo',
      city: 'Cairo',
      district: 'New Cairo',
      description:
        'Modern duplex and studio rental units with underground parking and gated security.',
      status: PropertyStatus.ACTIVE,
    },
  });

  // Units under Maadi Degla Residence (4 units)
  const unitApt101 = await prisma.unit.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitNumber: 'Apt 101',
      floor: '1',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('145.00'),
      notes: '3 bedrooms, renovated kitchen, prepaid electricity and gas meters.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitApt202 = await prisma.unit.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitNumber: 'Apt 202',
      floor: '2',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('160.00'),
      notes: 'Corner balcony facing Street 216, split AC units in all rooms.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitShopG1 = await prisma.unit.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitNumber: 'Shop G1',
      floor: 'G',
      unitType: UnitType.SHOP,
      areaSqm: new Prisma.Decimal('72.00'),
      notes: '6-meter corner glass storefront licensed for retail pharmacy.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitApt301 = await prisma.unit.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitNumber: 'Apt 301',
      floor: '3',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('150.00'),
      notes: 'Vacant for painting and plumbing refresh after early move-out.',
      administrativeStatus: UnitAdministrativeStatus.MAINTENANCE,
    },
  });

  // Units under Fifth Settlement Courtyard (2 units)
  const unitDuplexA1 = await prisma.unit.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: newCairoCourtyard.id,
      unitNumber: 'Duplex A1',
      floor: '1-2',
      unitType: UnitType.DUPLEX,
      areaSqm: new Prisma.Decimal('230.00'),
      notes: 'Private garden terrace and 2 dedicated garage bays.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitStudioB2 = await prisma.unit.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: newCairoCourtyard.id,
      unitNumber: 'Studio B2',
      floor: '3',
      unitType: UnitType.STUDIO,
      areaSqm: new Prisma.Decimal('62.00'),
      notes: 'Furnished studio ready for January 2027 lease start.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  // Karim's Tenants (6 distinct tenants)
  const tenantYoussef = await prisma.tenant.create({
    data: {
      ownerId: karimOwner.id,
      fullName: 'Youssef Adel El-Sharkawy',
      phone: '01012345678',
      email: 'youssef.adel@example.eg',
      notes: 'Civil engineer — consistently pays on time via InstaPay around the 4th.',
    },
  });

  const tenantMona = await prisma.tenant.create({
    data: {
      ownerId: karimOwner.id,
      fullName: 'Mona Samy Ibrahim',
      phone: '01123456789',
      email: 'mona.samy@example.eg',
      notes: 'Has a remaining balance from November plus overdue December rent.',
    },
  });

  const tenantPharmacy = await prisma.tenant.create({
    data: {
      ownerId: karimOwner.id,
      fullName: 'Green Cross Pharmacy (Dr. Hossam Fouad)',
      phone: '01223344556',
      email: 'accounts@greencross.example.eg',
      notes: '2-year retail lease — pays monthly by corporate bank transfer.',
    },
  });

  const tenantHany = await prisma.tenant.create({
    data: {
      ownerId: karimOwner.id,
      fullName: 'Hany Fawzy Abdel-Latif',
      phone: '01551122334',
      email: 'hany.fawzy@example.eg',
      notes: 'Former Apt 301 tenant — terminated early on Sep 30, 2026 due to relocation.',
    },
  });

  const tenantNadiaM = await prisma.tenant.create({
    data: {
      ownerId: karimOwner.id,
      fullName: 'Dr. Nadia El-Masry',
      phone: '01098765432',
      email: 'nadia.elmasry@example.eg',
      notes: 'Pays multi-month advances via CIB transfer with a scheduled Mar 2027 rent amendment.',
    },
  });

  const tenantTamer = await prisma.tenant.create({
    data: {
      ownerId: karimOwner.id,
      fullName: 'Tamer Nabil Mansour',
      phone: '01144556677',
      email: 'tamer.nabil@example.eg',
      notes: 'Draft lease prepared for Studio B2 starting Jan 1, 2027.',
    },
  });

  // Lease 1: Apt 101 — On-time payer + 10% Annual Escalation + Move-In & Periodic Inspections
  const leaseApt101 = await prisma.lease.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitId: unitApt101.id,
      tenantId: tenantYoussef.id,
      startDate: utcDate('2026-06-01'),
      endDate: utcDate('2028-05-31'),
      monthlyRent: new Prisma.Decimal('14000.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('28000.00'),
      currency: 'EGP',
      escalationType: RentEscalationType.PERCENT,
      escalationValue: new Prisma.Decimal('10.00'),
      escalationIntervalMonths: 12,
      escalationRounding: RentRoundingMode.NEAREST_10,
      status: LeaseStatus.ACTIVE,
      notes: '2-year residential lease with automatic 10% annual escalation.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: karimOwner.id,
      leaseId: leaseApt101.id,
      tenantId: tenantYoussef.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('28000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-05-29'),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: 'IP-DEP-101-20260529',
      reason: 'Two-month security deposit collected at handover',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsApt101 = generateMonthlyPeriods('2026-06-01', '2028-05-31', 5);
  for (const [idx, p] of periodsApt101.entries()) {
    const amountDue = idx >= 12 ? '15400.00' : '14000.00';
    const schedule = await prisma.rentSchedule.create({
      data: {
        ownerId: karimOwner.id,
        leaseId: leaseApt101.id,
        tenantId: tenantYoussef.id,
        unitId: unitApt101.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal(amountDue),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-12-05') {
      const payment = await prisma.payment.create({
        data: {
          ownerId: karimOwner.id,
          tenantId: tenantYoussef.id,
          leaseId: leaseApt101.id,
          amount: new Prisma.Decimal('14000.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.INSTAPAY,
          referenceNumber: `IP-101-${dueIso.replace(/-/g, '')}`,
          notes: `Monthly rent for ${dueIso.slice(0, 7)} via InstaPay`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-karim-101-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: karimOwner.id,
          paymentId: payment.id,
          rentScheduleId: schedule.id,
          amount: new Prisma.Decimal('14000.00'),
        },
      });
    }
  }

  // Finalized Move-In & Periodic Inspection on Apt 101
  const apt101MoveIn = await prisma.unitInspection.create({
    data: {
      ownerId: karimOwner.id,
      unitId: unitApt101.id,
      leaseId: leaseApt101.id,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.FINALIZED,
      inspectedAt: utcDate('2026-06-01'),
      electricityMeter: new Prisma.Decimal('4120.50'),
      waterMeter: new Prisma.Decimal('812.00'),
      gasMeter: new Prisma.Decimal('305.20'),
      electricityCardBalance: new Prisma.Decimal('350.00'),
      electricityCardHandedOver: true,
      gasCardBalance: new Prisma.Decimal('180.00'),
      gasCardHandedOver: true,
      keysCount: 3,
      generalNotes: 'Freshly painted apartment; all appliances tested at handover.',
      finalizedAt: new Date('2026-06-01T12:00:00.000Z'),
      originalFinalizedAt: new Date('2026-06-01T12:00:00.000Z'),
    },
  });

  await prisma.inspectionItem.createMany({
    data: [
      {
        ownerId: karimOwner.id,
        inspectionId: apt101MoveIn.id,
        areaKey: 'walls_paint',
        label: 'Walls & Paint',
        condition: ItemCondition.GOOD,
        room: 'Living Room',
        sortOrder: 1,
      },
      {
        ownerId: karimOwner.id,
        inspectionId: apt101MoveIn.id,
        areaKey: 'kitchen_plumbing',
        label: 'Kitchen Sink & Mixer',
        condition: ItemCondition.GOOD,
        room: 'Kitchen',
        sortOrder: 2,
      },
      {
        ownerId: karimOwner.id,
        inspectionId: apt101MoveIn.id,
        areaKey: 'ac_units',
        label: 'Split AC Units',
        condition: ItemCondition.GOOD,
        quantity: 3,
        room: 'All Rooms',
        sortOrder: 3,
      },
    ],
  });

  await prisma.unitInspection.create({
    data: {
      ownerId: karimOwner.id,
      unitId: unitApt101.id,
      leaseId: leaseApt101.id,
      type: InspectionType.PERIODIC,
      status: InspectionStatus.FINALIZED,
      inspectedAt: utcDate('2026-12-01'),
      electricityMeter: new Prisma.Decimal('5890.00'),
      waterMeter: new Prisma.Decimal('945.00'),
      gasMeter: new Prisma.Decimal('418.60'),
      keysCount: 3,
      generalNotes: '6-month routine check — apartment well maintained; minor kitchen sink drip noted.',
      finalizedAt: new Date('2026-12-01T15:30:00.000Z'),
      originalFinalizedAt: new Date('2026-12-01T15:30:00.000Z'),
    },
  });

  // Lease 2: Apt 202 — Partial Payment + Overdue Arrears (Nov partial 9,000 / 6,500 due; Dec 15,500 overdue)
  const leaseApt202 = await prisma.lease.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitId: unitApt202.id,
      tenantId: tenantMona.id,
      startDate: utcDate('2026-07-01'),
      endDate: utcDate('2027-06-30'),
      monthlyRent: new Prisma.Decimal('15500.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('31000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'Rent due on the 1st of every month.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: karimOwner.id,
      leaseId: leaseApt202.id,
      tenantId: tenantMona.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('31000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-06-26'),
      paymentMethod: PaymentMethod.CASH,
      referenceNumber: 'CASH-DEP-202',
      reason: 'Cash security deposit (2 months)',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsApt202 = generateMonthlyPeriods('2026-07-01', '2027-06-30', 1);
  for (const p of periodsApt202) {
    const schedule = await prisma.rentSchedule.create({
      data: {
        ownerId: karimOwner.id,
        leaseId: leaseApt202.id,
        tenantId: tenantMona.id,
        unitId: unitApt202.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('15500.00'),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-10-01') {
      const payment = await prisma.payment.create({
        data: {
          ownerId: karimOwner.id,
          tenantId: tenantMona.id,
          leaseId: leaseApt202.id,
          amount: new Prisma.Decimal('15500.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.CASH,
          referenceNumber: `CASH-202-${dueIso.replace(/-/g, '')}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-karim-202-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: karimOwner.id,
          paymentId: payment.id,
          rentScheduleId: schedule.id,
          amount: new Prisma.Decimal('15500.00'),
        },
      });
    } else if (dueIso === '2026-11-01') {
      const partialPayment = await prisma.payment.create({
        data: {
          ownerId: karimOwner.id,
          tenantId: tenantMona.id,
          leaseId: leaseApt202.id,
          amount: new Prisma.Decimal('9000.00'),
          currency: 'EGP',
          paymentDate: utcDate('2026-11-09'),
          paymentMethod: PaymentMethod.CASH,
          referenceNumber: 'CASH-202-20261109-PART',
          notes: 'Partial payment toward Nov 2026 rent (6,500 EGP remaining overdue)',
          status: TransactionStatus.POSTED,
          idempotencyKey: 'seed-karim-202-2026-11-part',
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: karimOwner.id,
          paymentId: partialPayment.id,
          rentScheduleId: schedule.id,
          amount: new Prisma.Decimal('9000.00'),
        },
      });
    }
  }

  // Lease 3: Shop G1 — Commercial Pharmacy + Reversed Erroneous Payment & Clean Replacement
  const leaseShopG1 = await prisma.lease.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitId: unitShopG1.id,
      tenantId: tenantPharmacy.id,
      startDate: utcDate('2026-09-01'),
      endDate: utcDate('2028-08-31'),
      monthlyRent: new Prisma.Decimal('26000.00'),
      dueDay: 10,
      securityDeposit: new Prisma.Decimal('52000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'Ground-floor retail pharmacy lease.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: karimOwner.id,
      leaseId: leaseShopG1.id,
      tenantId: tenantPharmacy.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('52000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-08-27'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'NBE-DEP-G1',
      reason: 'Commercial security deposit (2 months)',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsShopG1 = generateMonthlyPeriods('2026-09-01', '2027-08-31', 10);
  const schedulesShopG1 = [];
  for (const p of periodsShopG1) {
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: karimOwner.id,
        leaseId: leaseShopG1.id,
        tenantId: tenantPharmacy.id,
        unitId: unitShopG1.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('26000.00'),
        currency: 'EGP',
      },
    });
    schedulesShopG1.push(sched);
  }

  for (const sched of schedulesShopG1.slice(0, 3)) {
    const dueIso = formatUtcIso(sched.dueDate);
    const pay = await prisma.payment.create({
      data: {
        ownerId: karimOwner.id,
        tenantId: tenantPharmacy.id,
        leaseId: leaseShopG1.id,
        amount: new Prisma.Decimal('26000.00'),
        currency: 'EGP',
        paymentDate: sched.dueDate,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        referenceNumber: `NBE-G1-${dueIso.replace(/-/g, '')}`,
        status: TransactionStatus.POSTED,
        idempotencyKey: `seed-karim-g1-${dueIso}`,
      },
    });
    await prisma.paymentAllocation.create({
      data: {
        ownerId: karimOwner.id,
        paymentId: pay.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('26000.00'),
      },
    });
  }

  const decShopSchedule = schedulesShopG1[3]!;
  const reversedWrongPayment = await prisma.payment.create({
    data: {
      ownerId: karimOwner.id,
      tenantId: tenantPharmacy.id,
      leaseId: leaseShopG1.id,
      amount: new Prisma.Decimal('21500.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-12-09'),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: 'IP-ERR-9901',
      notes: 'Incorrectly keyed payment amount',
      status: TransactionStatus.REVERSED,
      reversedAt: new Date('2026-12-09T14:20:00.000Z'),
      reversedByUserId: karimOwner.id,
      reversalReason: 'Entered 21,500 instead of 26,000 EGP by mistake; reversed and re-recorded.',
      idempotencyKey: 'seed-karim-g1-dec-rev',
    },
  });

  await prisma.paymentAllocation.create({
    data: {
      ownerId: karimOwner.id,
      paymentId: reversedWrongPayment.id,
      rentScheduleId: decShopSchedule.id,
      amount: new Prisma.Decimal('21500.00'),
      isReversed: true,
      reversedAt: new Date('2026-12-09T14:20:00.000Z'),
    },
  });

  const cleanDecShopPayment = await prisma.payment.create({
    data: {
      ownerId: karimOwner.id,
      tenantId: tenantPharmacy.id,
      leaseId: leaseShopG1.id,
      amount: new Prisma.Decimal('26000.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-12-10'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'NBE-G1-20261210',
      notes: 'Corrected December 2026 rent transfer',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-karim-g1-dec-clean',
    },
  });

  await prisma.paymentAllocation.create({
    data: {
      ownerId: karimOwner.id,
      paymentId: cleanDecShopPayment.id,
      rentScheduleId: decShopSchedule.id,
      amount: new Prisma.Decimal('26000.00'),
    },
  });

  // Lease 4: Apt 301 — Early-Terminated + Deposit Deduction/Refund + Voided Schedules
  const leaseApt301 = await prisma.lease.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitId: unitApt301.id,
      tenantId: tenantHany.id,
      startDate: utcDate('2026-04-01'),
      endDate: utcDate('2027-03-31'),
      monthlyRent: new Prisma.Decimal('11500.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('23000.00'),
      currency: 'EGP',
      status: LeaseStatus.TERMINATED,
      terminatedAt: utcDate('2026-09-30'),
      terminationReason: 'Mutual early termination — tenant relocated abroad.',
    },
  });

  await prisma.depositTransaction.createMany({
    data: [
      {
        ownerId: karimOwner.id,
        leaseId: leaseApt301.id,
        tenantId: tenantHany.id,
        type: DepositTransactionType.COLLECTION,
        amount: new Prisma.Decimal('23000.00'),
        currency: 'EGP',
        transactionDate: utcDate('2026-03-28'),
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: 'IP-DEP-301-IN',
        reason: 'Security deposit collected at move-in',
        status: TransactionStatus.POSTED,
      },
      {
        ownerId: karimOwner.id,
        leaseId: leaseApt301.id,
        tenantId: tenantHany.id,
        type: DepositTransactionType.DEDUCTION,
        amount: new Prisma.Decimal('3500.00'),
        currency: 'EGP',
        transactionDate: utcDate('2026-10-02'),
        paymentMethod: PaymentMethod.OTHER,
        reason: 'Wall repainting and bathroom valve repairs per move-out inspection',
        status: TransactionStatus.POSTED,
      },
      {
        ownerId: karimOwner.id,
        leaseId: leaseApt301.id,
        tenantId: tenantHany.id,
        type: DepositTransactionType.REFUND,
        amount: new Prisma.Decimal('19500.00'),
        currency: 'EGP',
        transactionDate: utcDate('2026-10-03'),
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: 'IP-DEP-301-OUT',
        reason: 'Net security deposit refunded after repair deductions',
        status: TransactionStatus.POSTED,
      },
    ],
  });

  const periodsApt301 = generateMonthlyPeriods('2026-04-01', '2027-03-31', 5);
  for (const p of periodsApt301) {
    const pStartIso = formatUtcIso(p.periodStart);
    const isAfterTermination = pStartIso > '2026-09-30';
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: karimOwner.id,
        leaseId: leaseApt301.id,
        tenantId: tenantHany.id,
        unitId: unitApt301.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('11500.00'),
        currency: 'EGP',
        isVoided: isAfterTermination,
        voidedAt: isAfterTermination
          ? new Date('2026-09-30T18:00:00.000Z')
          : null,
        voidReason: isAfterTermination
          ? 'Auto-voided following early lease termination on 2026-09-30'
          : null,
      },
    });

    if (!isAfterTermination) {
      const pay = await prisma.payment.create({
        data: {
          ownerId: karimOwner.id,
          tenantId: tenantHany.id,
          leaseId: leaseApt301.id,
          amount: new Prisma.Decimal('11500.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.INSTAPAY,
          referenceNumber: `IP-301-${pStartIso.slice(0, 7)}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-karim-301-${pStartIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: karimOwner.id,
          paymentId: pay.id,
          rentScheduleId: sched.id,
          amount: new Prisma.Decimal('11500.00'),
        },
      });
    }
  }

  // Lease 5: Duplex A1 — Month-End Clamping (dueDay=31) + Rent Amendment + Advance Lease Credit
  const leaseDuplexA1 = await prisma.lease.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: newCairoCourtyard.id,
      unitId: unitDuplexA1.id,
      tenantId: tenantNadiaM.id,
      startDate: utcDate('2026-09-01'),
      endDate: utcDate('2027-08-31'),
      monthlyRent: new Prisma.Decimal('24000.00'),
      dueDay: 31,
      securityDeposit: new Prisma.Decimal('44000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'Month-end due date (31st clamped automatically in shorter months).',
    },
  });

  await prisma.rentAmendment.create({
    data: {
      ownerId: karimOwner.id,
      leaseId: leaseDuplexA1.id,
      effectiveFromPeriodStart: utcDate('2027-03-01'),
      previousRent: new Prisma.Decimal('22000.00'),
      newRent: new Prisma.Decimal('24000.00'),
      reason: 'Scheduled second-half rent adjustment agreed upon lease signing.',
      createdByUserId: karimOwner.id,
    },
  });

  const periodsDuplexA1 = generateMonthlyPeriods('2026-09-01', '2027-08-31', 31);
  const schedulesDuplexA1 = [];
  for (const p of periodsDuplexA1) {
    const pStartIso = formatUtcIso(p.periodStart);
    const amountForPeriod =
      pStartIso >= '2027-03-01' ? '24000.00' : '22000.00';
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: karimOwner.id,
        leaseId: leaseDuplexA1.id,
        tenantId: tenantNadiaM.id,
        unitId: unitDuplexA1.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal(amountForPeriod),
        currency: 'EGP',
      },
    });
    schedulesDuplexA1.push(sched);
  }

  // Lump-sum advance transfer of 94,000 EGP covering Sep-Dec (4 * 22,000 = 88,000) -> 6,000 EGP credit
  const advanceTransfer = await prisma.payment.create({
    data: {
      ownerId: karimOwner.id,
      tenantId: tenantNadiaM.id,
      leaseId: leaseDuplexA1.id,
      amount: new Prisma.Decimal('94000.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-09-25'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'CIB-TRF-20260925-8841',
      notes: '4-month advance transfer with 6,000 EGP unallocated credit toward Jan 2027.',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-karim-duplex-94k',
    },
  });

  for (const sched of schedulesDuplexA1.slice(0, 4)) {
    await prisma.paymentAllocation.create({
      data: {
        ownerId: karimOwner.id,
        paymentId: advanceTransfer.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('22000.00'),
      },
    });
  }

  // Lease 6: Studio B2 — Draft Future Lease (unit remains vacant today)
  await prisma.lease.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: newCairoCourtyard.id,
      unitId: unitStudioB2.id,
      tenantId: tenantTamer.id,
      startDate: utcDate('2027-01-01'),
      endDate: utcDate('2027-12-31'),
      monthlyRent: new Prisma.Decimal('10500.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('21000.00'),
      currency: 'EGP',
      status: LeaseStatus.DRAFT,
      notes: 'Draft lease awaiting wet signature and deposit transfer.',
    },
  });

  // Karim's Expenses (4 posted + 1 reversed duplicate)
  const turnaroundExpense = await prisma.expense.create({
    data: {
      ownerId: karimOwner.id,
      propertyId: maadiResidence.id,
      unitId: unitApt301.id,
      amount: new Prisma.Decimal('4200.00'),
      currency: 'EGP',
      category: ExpenseCategory.REPAIRS,
      description: 'Apt 301 bathroom plumbing overhaul and full interior repainting',
      expenseDate: utcDate('2026-12-07'),
      paymentMethod: PaymentMethod.CASH,
      vendor: 'Cairo Home Works',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-karim-exp-301-turnaround',
    },
  });

  await prisma.expense.createMany({
    data: [
      {
        ownerId: karimOwner.id,
        propertyId: maadiResidence.id,
        unitId: null,
        amount: new Prisma.Decimal('2800.00'),
        currency: 'EGP',
        category: ExpenseCategory.MAINTENANCE,
        description: 'Monthly elevator preventive maintenance & control cable',
        expenseDate: utcDate('2026-12-03'),
        paymentMethod: PaymentMethod.INSTAPAY,
        vendor: 'Delta Elevators Engineering',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-karim-exp-elevator-dec',
      },
      {
        ownerId: karimOwner.id,
        propertyId: maadiResidence.id,
        unitId: null,
        amount: new Prisma.Decimal('1150.00'),
        currency: 'EGP',
        category: ExpenseCategory.UTILITIES,
        description: 'Common staircase electricity & booster water pump bill',
        expenseDate: utcDate('2026-12-08'),
        paymentMethod: PaymentMethod.CASH,
        vendor: 'South Cairo Electricity Co.',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-karim-exp-elec-dec',
      },
      {
        ownerId: karimOwner.id,
        propertyId: newCairoCourtyard.id,
        unitId: null,
        amount: new Prisma.Decimal('3600.00'),
        currency: 'EGP',
        category: ExpenseCategory.PROPERTY_FEES,
        description: 'Compound security, landscaping & HOA contribution — Dec 2026',
        expenseDate: utcDate('2026-12-05'),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        vendor: 'Courtyard Owners Association',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-karim-exp-hoa-dec',
      },
      {
        ownerId: karimOwner.id,
        propertyId: maadiResidence.id,
        unitId: null,
        amount: new Prisma.Decimal('2800.00'),
        currency: 'EGP',
        category: ExpenseCategory.MAINTENANCE,
        description: 'Duplicate entry for December elevator maintenance invoice',
        expenseDate: utcDate('2026-12-03'),
        paymentMethod: PaymentMethod.INSTAPAY,
        vendor: 'Delta Elevators Engineering',
        status: TransactionStatus.REVERSED,
        reversedAt: new Date('2026-12-03T16:10:00.000Z'),
        reversedByUserId: karimOwner.id,
        reversalReason: 'Duplicate invoice entry reversed during monthly review.',
        idempotencyKey: 'seed-karim-exp-elevator-dup',
      },
    ],
  });

  // Karim's Maintenance Tickets (3 tickets across OPEN / IN_PROGRESS / RESOLVED)
  await prisma.maintenanceRequest.createMany({
    data: [
      {
        ownerId: karimOwner.id,
        propertyId: maadiResidence.id,
        unitId: unitApt202.id,
        leaseId: leaseApt202.id,
        title: 'Living room split AC compressor not cooling',
        description: 'Tenant reported warm airflow; technician scheduled to inspect refrigerant & capacitor.',
        category: MaintenanceCategory.AC,
        priority: MaintenancePriority.HIGH,
        status: MaintenanceStatus.IN_PROGRESS,
        costBearer: CostBearer.OWNER,
        estimatedCost: new Prisma.Decimal('1850.00'),
        vendor: 'CoolAir Egypt Services',
        reportedAt: utcDate('2026-12-22'),
      },
      {
        ownerId: karimOwner.id,
        propertyId: maadiResidence.id,
        unitId: unitApt101.id,
        leaseId: leaseApt101.id,
        title: 'Under-sink kitchen mixer slow leak',
        description: 'Noted during December periodic inspection; flexible supply hose needs replacement.',
        category: MaintenanceCategory.PLUMBING,
        priority: MaintenancePriority.MEDIUM,
        status: MaintenanceStatus.OPEN,
        costBearer: CostBearer.OWNER,
        estimatedCost: new Prisma.Decimal('450.00'),
        reportedAt: utcDate('2026-12-26'),
      },
      {
        ownerId: karimOwner.id,
        propertyId: maadiResidence.id,
        unitId: unitApt301.id,
        leaseId: leaseApt301.id,
        title: 'Unit 301 turnaround painting & bathroom valve replacement',
        description: 'Full interior refresh completed after September early move-out.',
        category: MaintenanceCategory.PAINTING,
        priority: MaintenancePriority.LOW,
        status: MaintenanceStatus.RESOLVED,
        costBearer: CostBearer.OWNER,
        estimatedCost: new Prisma.Decimal('4000.00'),
        actualCost: new Prisma.Decimal('4200.00'),
        vendor: 'Cairo Home Works',
        reportedAt: utcDate('2026-12-02'),
        resolvedAt: utcDate('2026-12-07'),
        resolutionNotes: 'Completed and settled as unit repair expense.',
        expenseId: turnaroundExpense.id,
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      {
        ownerId: karimOwner.id,
        actorUserId: karimOwner.id,
        entityType: 'LEASE',
        entityId: leaseDuplexA1.id,
        action: AuditAction.AMEND_RENT,
        beforeSnapshot: { monthlyRent: '22000.00' },
        afterSnapshot: {
          monthlyRent: '24000.00',
          effectiveFromPeriodStart: '2027-03-01',
        },
        reason: 'Scheduled second-half rent adjustment',
      },
      {
        ownerId: karimOwner.id,
        actorUserId: karimOwner.id,
        entityType: 'PAYMENT',
        entityId: reversedWrongPayment.id,
        action: AuditAction.REVERSE,
        beforeSnapshot: { status: 'POSTED', amount: '21500.00' },
        afterSnapshot: { status: 'REVERSED', amount: '21500.00' },
        reason: reversedWrongPayment.reversalReason,
      },
      {
        ownerId: karimOwner.id,
        actorUserId: karimOwner.id,
        entityType: 'LEASE',
        entityId: leaseApt301.id,
        action: AuditAction.TERMINATE,
        beforeSnapshot: { status: 'ACTIVE' },
        afterSnapshot: { status: 'TERMINATED', terminatedAt: '2026-09-30' },
        reason: leaseApt301.terminationReason,
      },
    ],
  });

  // =========================================================================
  // ACCOUNT 2: NADIA FAROUK — Commercial Offices & West-Cairo / Coastal Villas
  // (3 Properties incl. 1 Archived, 6 Units, 5 Tenants, 5 Leases, Completely Different Data)
  // =========================================================================
  const smartVillageHub = await prisma.property.create({
    data: {
      ownerId: nadiaOwner.id,
      name: 'Smart Village Business Hub',
      propertyType: PropertyType.COMMERCIAL,
      address: 'Building B114, Smart Village, Km 28 Cairo-Alex Desert Rd',
      city: 'Giza',
      district: 'Smart Village',
      description:
        'Grade-A corporate office suites with central HVAC, fiber redundancy, and reception.',
      status: PropertyStatus.ACTIVE,
    },
  });

  const beverlyVillas = await prisma.property.create({
    data: {
      ownerId: nadiaOwner.id,
      name: 'Beverly Hills Compound Villas',
      propertyType: PropertyType.VILLA,
      address: 'Zone 4, Beverly Hills, Sheikh Zayed City',
      city: 'Giza',
      district: 'Sheikh Zayed',
      description:
        'Standalone family villas with private gardens and heated pools.',
      status: PropertyStatus.ACTIVE,
    },
  });

  const northCoastChalet = await prisma.property.create({
    data: {
      ownerId: nadiaOwner.id,
      name: 'Hacienda Bay Coastal Chalet',
      propertyType: PropertyType.APARTMENT,
      address: 'Lagoon Row C, Hacienda Bay, Sidi Abdel Rahman',
      city: 'Matrouh',
      district: 'North Coast',
      description:
        'Seasonal summer chalet archived for off-season while keeping historical ledger intact.',
      status: PropertyStatus.ARCHIVED,
    },
  });

  // Units under Smart Village Business Hub (3 offices)
  const unitOffice401 = await prisma.unit.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: smartVillageHub.id,
      unitNumber: 'Office 401',
      floor: '4',
      unitType: UnitType.OFFICE,
      areaSqm: new Prisma.Decimal('125.00'),
      notes: 'Glass-partitioned tech office with dedicated server closet.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitOffice405 = await prisma.unit.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: smartVillageHub.id,
      unitNumber: 'Office 405',
      floor: '4',
      unitType: UnitType.OFFICE,
      areaSqm: new Prisma.Decimal('98.00'),
      notes: 'Executive suite with boardroom and kitchenette.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  await prisma.unit.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: smartVillageHub.id,
      unitNumber: 'Office 408',
      floor: '4',
      unitType: UnitType.OFFICE,
      areaSqm: new Prisma.Decimal('85.00'),
      notes: 'Vacant move-in ready suite open for corporate tours.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  // Units under Beverly Hills Compound Villas (2 villas)
  const unitVilla14 = await prisma.unit.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: beverlyVillas.id,
      unitNumber: 'Villa 14',
      floor: 'G+1',
      unitType: UnitType.VILLA,
      areaSqm: new Prisma.Decimal('360.00'),
      notes: '4-bedroom standalone villa with swimming pool and driver room.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitVilla19 = await prisma.unit.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: beverlyVillas.id,
      unitNumber: 'Villa 19',
      floor: 'G+1',
      unitType: UnitType.VILLA,
      areaSqm: new Prisma.Decimal('340.00'),
      notes: 'Corner landscaped garden villa leased to corporate expat.',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  // Unit under Archived North Coast Chalet (1 archived chalet)
  const unitChaletC12 = await prisma.unit.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: northCoastChalet.id,
      unitNumber: 'Chalet C-12',
      floor: '1',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('140.00'),
      notes: 'Lagoon-view 3-bedroom seasonal chalet.',
      administrativeStatus: UnitAdministrativeStatus.ARCHIVED,
    },
  });

  // Nadia's Tenants (5 distinct commercial & residential tenants)
  const tenantNileDigital = await prisma.tenant.create({
    data: {
      ownerId: nadiaOwner.id,
      fullName: 'Nile Digital Labs LLC (Ramy Adel)',
      phone: '01066778899',
      email: 'finance@niledigitallabs.example.eg',
      notes: 'Software studio — rent due on the 15th via QNB corporate wire.',
    },
  });

  const tenantHorizonLegal = await prisma.tenant.create({
    data: {
      ownerId: nadiaOwner.id,
      fullName: 'Horizon Legal Advisors',
      phone: '01277889900',
      email: 'billing@horizonlegal.example.eg',
      notes: 'Boutique corporate law firm — consistently settles on the 1st.',
    },
  });

  const tenantSherifDina = await prisma.tenant.create({
    data: {
      ownerId: nadiaOwner.id,
      fullName: 'Sherif & Dina Mansour',
      phone: '01005558899',
      email: 'sherif.mansour@example.eg',
      notes: 'Family villa lease — prefers paying quarterly in advance.',
    },
  });

  const tenantMarkReynolds = await prisma.tenant.create({
    data: {
      ownerId: nadiaOwner.id,
      fullName: 'Mark Reynolds',
      phone: '01204443322',
      email: 'm.reynolds@example.com',
      notes: 'Expat engineering director — December rent pending bank wire clearance.',
    },
  });

  const tenantSeasonalGuest = await prisma.tenant.create({
    data: {
      ownerId: nadiaOwner.id,
      fullName: 'Laila & Omar Hegazy',
      phone: '01119998877',
      email: 'laila.hegazy@example.eg',
      notes: 'Summer 2026 seasonal chalet tenants (June–August 2026).',
    },
  });

  // Nadia Lease 1: Office 401 — Fixed +2,500 EGP Annual Escalation, paid through Nov, Dec open
  const leaseOffice401 = await prisma.lease.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: smartVillageHub.id,
      unitId: unitOffice401.id,
      tenantId: tenantNileDigital.id,
      startDate: utcDate('2026-08-01'),
      endDate: utcDate('2028-07-31'),
      monthlyRent: new Prisma.Decimal('32000.00'),
      dueDay: 15,
      securityDeposit: new Prisma.Decimal('64000.00'),
      currency: 'EGP',
      escalationType: RentEscalationType.FIXED_AMOUNT,
      escalationValue: new Prisma.Decimal('2500.00'),
      escalationIntervalMonths: 12,
      escalationRounding: RentRoundingMode.NONE,
      status: LeaseStatus.ACTIVE,
      notes: '2-year corporate office lease with fixed +2,500 EGP annual step.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: nadiaOwner.id,
      leaseId: leaseOffice401.id,
      tenantId: tenantNileDigital.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('64000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-07-28'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'QNB-DEP-401',
      reason: 'Corporate office deposit (2 months)',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsOffice401 = generateMonthlyPeriods('2026-08-01', '2028-07-31', 15);
  for (const [idx, p] of periodsOffice401.entries()) {
    const amountDue = idx >= 12 ? '34500.00' : '32000.00';
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: nadiaOwner.id,
        leaseId: leaseOffice401.id,
        tenantId: tenantNileDigital.id,
        unitId: unitOffice401.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal(amountDue),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-11-15') {
      const pay = await prisma.payment.create({
        data: {
          ownerId: nadiaOwner.id,
          tenantId: tenantNileDigital.id,
          leaseId: leaseOffice401.id,
          amount: new Prisma.Decimal('32000.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          referenceNumber: `QNB-401-${dueIso.replace(/-/g, '')}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-nadia-401-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: nadiaOwner.id,
          paymentId: pay.id,
          rentScheduleId: sched.id,
          amount: new Prisma.Decimal('32000.00'),
        },
      });
    }
  }

  // Nadia Lease 2: Office 405 — Fully paid through Dec 2026 + Finalized Move-In Inspection
  const leaseOffice405 = await prisma.lease.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: smartVillageHub.id,
      unitId: unitOffice405.id,
      tenantId: tenantHorizonLegal.id,
      startDate: utcDate('2026-09-01'),
      endDate: utcDate('2027-08-31'),
      monthlyRent: new Prisma.Decimal('24500.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('49000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'Annual office lease with Horizon Legal Advisors.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: nadiaOwner.id,
      leaseId: leaseOffice405.id,
      tenantId: tenantHorizonLegal.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('49000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-08-29'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'HSBC-DEP-405',
      reason: 'Two-month security deposit',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsOffice405 = generateMonthlyPeriods('2026-09-01', '2027-08-31', 1);
  for (const p of periodsOffice405) {
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: nadiaOwner.id,
        leaseId: leaseOffice405.id,
        tenantId: tenantHorizonLegal.id,
        unitId: unitOffice405.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('24500.00'),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-12-01') {
      const pay = await prisma.payment.create({
        data: {
          ownerId: nadiaOwner.id,
          tenantId: tenantHorizonLegal.id,
          leaseId: leaseOffice405.id,
          amount: new Prisma.Decimal('24500.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          referenceNumber: `HSBC-405-${dueIso.replace(/-/g, '')}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-nadia-405-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: nadiaOwner.id,
          paymentId: pay.id,
          rentScheduleId: sched.id,
          amount: new Prisma.Decimal('24500.00'),
        },
      });
    }
  }

  const office405MoveIn = await prisma.unitInspection.create({
    data: {
      ownerId: nadiaOwner.id,
      unitId: unitOffice405.id,
      leaseId: leaseOffice405.id,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.FINALIZED,
      inspectedAt: utcDate('2026-09-01'),
      electricityMeter: new Prisma.Decimal('12050.00'),
      waterMeter: new Prisma.Decimal('320.00'),
      keysCount: 4,
      generalNotes: 'Turnkey office handover with access keycards and boardroom glass intact.',
      finalizedAt: new Date('2026-09-01T10:00:00.000Z'),
      originalFinalizedAt: new Date('2026-09-01T10:00:00.000Z'),
    },
  });

  await prisma.inspectionItem.createMany({
    data: [
      {
        ownerId: nadiaOwner.id,
        inspectionId: office405MoveIn.id,
        areaKey: 'glass_partitions',
        label: 'Glass Partitions & Doors',
        condition: ItemCondition.GOOD,
        room: 'Boardroom',
        sortOrder: 1,
      },
      {
        ownerId: nadiaOwner.id,
        inspectionId: office405MoveIn.id,
        areaKey: 'central_hvac',
        label: 'Central HVAC Diffusers & Thermostat',
        condition: ItemCondition.GOOD,
        room: 'Main Floor',
        sortOrder: 2,
      },
    ],
  });

  // Nadia Lease 3: Villa 14 — Quarterly Advance Payments (Aug–Jan covered in 2 quarterly transfers)
  const leaseVilla14 = await prisma.lease.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: beverlyVillas.id,
      unitId: unitVilla14.id,
      tenantId: tenantSherifDina.id,
      startDate: utcDate('2026-08-01'),
      endDate: utcDate('2027-07-31'),
      monthlyRent: new Prisma.Decimal('48000.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('96000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'Family villa lease settled via quarterly bank transfers.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: nadiaOwner.id,
      leaseId: leaseVilla14.id,
      tenantId: tenantSherifDina.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('96000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-07-25'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'CIB-DEP-V14',
      reason: 'Villa security deposit (2 months)',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsVilla14 = generateMonthlyPeriods('2026-08-01', '2027-07-31', 1);
  const schedulesVilla14 = [];
  for (const p of periodsVilla14) {
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: nadiaOwner.id,
        leaseId: leaseVilla14.id,
        tenantId: tenantSherifDina.id,
        unitId: unitVilla14.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('48000.00'),
        currency: 'EGP',
      },
    });
    schedulesVilla14.push(sched);
  }

  // Q1 (Aug, Sep, Oct = 144,000 EGP) & Q2 (Nov, Dec, Jan = 144,000 EGP)
  const villaQ1Pay = await prisma.payment.create({
    data: {
      ownerId: nadiaOwner.id,
      tenantId: tenantSherifDina.id,
      leaseId: leaseVilla14.id,
      amount: new Prisma.Decimal('144000.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-08-01'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'CIB-V14-Q1-2026',
      notes: 'Quarterly rent transfer (Aug–Oct 2026)',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-nadia-v14-q1',
    },
  });
  for (const sched of schedulesVilla14.slice(0, 3)) {
    await prisma.paymentAllocation.create({
      data: {
        ownerId: nadiaOwner.id,
        paymentId: villaQ1Pay.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('48000.00'),
      },
    });
  }

  const villaQ2Pay = await prisma.payment.create({
    data: {
      ownerId: nadiaOwner.id,
      tenantId: tenantSherifDina.id,
      leaseId: leaseVilla14.id,
      amount: new Prisma.Decimal('144000.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-11-01'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'CIB-V14-Q2-2026',
      notes: 'Quarterly rent transfer (Nov 2026–Jan 2027)',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-nadia-v14-q2',
    },
  });
  for (const sched of schedulesVilla14.slice(3, 6)) {
    await prisma.paymentAllocation.create({
      data: {
        ownerId: nadiaOwner.id,
        paymentId: villaQ2Pay.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('48000.00'),
      },
    });
  }

  // Nadia Lease 4: Villa 19 — Paid Oct–Nov, Dec Overdue (44,000 EGP)
  const leaseVilla19 = await prisma.lease.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: beverlyVillas.id,
      unitId: unitVilla19.id,
      tenantId: tenantMarkReynolds.id,
      startDate: utcDate('2026-10-01'),
      endDate: utcDate('2027-09-30'),
      monthlyRent: new Prisma.Decimal('44000.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('88000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'Expat villa lease — December bank wire awaiting settlement.',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: nadiaOwner.id,
      leaseId: leaseVilla19.id,
      tenantId: tenantMarkReynolds.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('88000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-09-28'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'HSBC-DEP-V19',
      reason: 'Two-month security deposit',
      status: TransactionStatus.POSTED,
    },
  });

  const periodsVilla19 = generateMonthlyPeriods('2026-10-01', '2027-09-30', 5);
  for (const p of periodsVilla19) {
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: nadiaOwner.id,
        leaseId: leaseVilla19.id,
        tenantId: tenantMarkReynolds.id,
        unitId: unitVilla19.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('44000.00'),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-11-05') {
      const pay = await prisma.payment.create({
        data: {
          ownerId: nadiaOwner.id,
          tenantId: tenantMarkReynolds.id,
          leaseId: leaseVilla19.id,
          amount: new Prisma.Decimal('44000.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          referenceNumber: `HSBC-V19-${dueIso.replace(/-/g, '')}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-nadia-v19-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: nadiaOwner.id,
          paymentId: pay.id,
          rentScheduleId: sched.id,
          amount: new Prisma.Decimal('44000.00'),
        },
      });
    }
  }

  // Nadia Lease 5: Archived North Coast Chalet — Expired Summer 2026 Lease (fully paid)
  const leaseChalet = await prisma.lease.create({
    data: {
      ownerId: nadiaOwner.id,
      propertyId: northCoastChalet.id,
      unitId: unitChaletC12.id,
      tenantId: tenantSeasonalGuest.id,
      startDate: utcDate('2026-06-01'),
      endDate: utcDate('2026-08-31'),
      monthlyRent: new Prisma.Decimal('65000.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('30000.00'),
      currency: 'EGP',
      status: LeaseStatus.EXPIRED,
      notes: 'Completed Summer 2026 North Coast seasonal lease.',
    },
  });

  const periodsChalet = generateMonthlyPeriods('2026-06-01', '2026-08-31', 1);
  for (const p of periodsChalet) {
    const dueIso = formatUtcIso(p.dueDate);
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: nadiaOwner.id,
        leaseId: leaseChalet.id,
        tenantId: tenantSeasonalGuest.id,
        unitId: unitChaletC12.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('65000.00'),
        currency: 'EGP',
      },
    });
    const pay = await prisma.payment.create({
      data: {
        ownerId: nadiaOwner.id,
        tenantId: tenantSeasonalGuest.id,
        leaseId: leaseChalet.id,
        amount: new Prisma.Decimal('65000.00'),
        currency: 'EGP',
        paymentDate: p.dueDate,
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: `IP-C12-${dueIso.replace(/-/g, '')}`,
        status: TransactionStatus.POSTED,
        idempotencyKey: `seed-nadia-c12-${dueIso}`,
      },
    });
    await prisma.paymentAllocation.create({
      data: {
        ownerId: nadiaOwner.id,
        paymentId: pay.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('65000.00'),
      },
    });
  }

  // Nadia's Expenses (4 distinct commercial & villa expenses)
  await prisma.expense.createMany({
    data: [
      {
        ownerId: nadiaOwner.id,
        propertyId: smartVillageHub.id,
        unitId: null,
        amount: new Prisma.Decimal('6800.00'),
        currency: 'EGP',
        category: ExpenseCategory.PROPERTY_FEES,
        description: 'Smart Village campus facility management & central chiller fee — Dec 2026',
        expenseDate: utcDate('2026-12-04'),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        vendor: 'Smart Village Facility Management',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-nadia-exp-sv-fm-dec',
      },
      {
        ownerId: nadiaOwner.id,
        propertyId: smartVillageHub.id,
        unitId: unitOffice405.id,
        amount: new Prisma.Decimal('2400.00'),
        currency: 'EGP',
        category: ExpenseCategory.MAINTENANCE,
        description: 'Annual fire-suppression & smoke sensor calibration certificate',
        expenseDate: utcDate('2026-12-11'),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        vendor: 'SafeGuard Fire Systems',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-nadia-exp-405-fire',
      },
      {
        ownerId: nadiaOwner.id,
        propertyId: beverlyVillas.id,
        unitId: unitVilla14.id,
        amount: new Prisma.Decimal('3900.00'),
        currency: 'EGP',
        category: ExpenseCategory.MAINTENANCE,
        description: 'Monthly pool water treatment & garden landscaping service',
        expenseDate: utcDate('2026-12-06'),
        paymentMethod: PaymentMethod.INSTAPAY,
        vendor: 'Zayed Green Landscapes',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-nadia-exp-v14-pool',
      },
      {
        ownerId: nadiaOwner.id,
        propertyId: beverlyVillas.id,
        unitId: unitVilla19.id,
        amount: new Prisma.Decimal('1950.00'),
        currency: 'EGP',
        category: ExpenseCategory.REPAIRS,
        description: 'Exterior perimeter LED floodlight replacement & timer switch',
        expenseDate: utcDate('2026-12-14'),
        paymentMethod: PaymentMethod.CASH,
        vendor: 'West Cairo Electrical Tech',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-nadia-exp-v19-lights',
      },
    ],
  });

  // Nadia's Maintenance Tickets (2 distinct tickets)
  await prisma.maintenanceRequest.createMany({
    data: [
      {
        ownerId: nadiaOwner.id,
        propertyId: smartVillageHub.id,
        unitId: unitOffice401.id,
        leaseId: leaseOffice401.id,
        title: 'Server room sub-breaker tripping under peak load',
        description: 'Nile Digital Labs requested an electrical load audit and 32A breaker upgrade.',
        category: MaintenanceCategory.ELECTRICAL,
        priority: MaintenancePriority.URGENT,
        status: MaintenanceStatus.OPEN,
        costBearer: CostBearer.OWNER,
        estimatedCost: new Prisma.Decimal('3200.00'),
        reportedAt: utcDate('2026-12-27'),
      },
      {
        ownerId: nadiaOwner.id,
        propertyId: beverlyVillas.id,
        unitId: unitVilla14.id,
        leaseId: leaseVilla14.id,
        title: 'Pool circulation pump valve & irrigation timer servicing',
        description: 'Technician replacing pressure gauge and garden solenoid valve.',
        category: MaintenanceCategory.PLUMBING,
        priority: MaintenancePriority.MEDIUM,
        status: MaintenanceStatus.IN_PROGRESS,
        costBearer: CostBearer.SHARED,
        estimatedCost: new Prisma.Decimal('2600.00'),
        vendor: 'AquaCare Pools Egypt',
        reportedAt: utcDate('2026-12-24'),
      },
    ],
  });

  console.log('✅ Seed completed successfully!');
  console.log(`   Account 1 (Cairo Residential / PRO Active):    ${DEMO_PRIMARY_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`   Account 2 (Commercial & Villas / PRO Trial):   ${DEMO_SECONDARY_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
