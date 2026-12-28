import {
  AuditAction,
  BillingInterval,
  BillingInvoiceStatus,
  DepositTransactionType,
  ExpenseCategory,
  LeaseStatus,
  PaymentMethod,
  PlanCode,
  Prisma,
  PrismaClient,
  PropertyStatus,
  PropertyType,
  SubscriptionStatus,
  TransactionStatus,
  UnitAdministrativeStatus,
  UnitType,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const DEMO_PRIMARY_EMAIL = 'ahmed.mansour@eirady.eg';
const DEMO_SECONDARY_EMAIL = 'sara.elshafei@eirady.eg';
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
      Date.UTC(pYear, pMonth - 1, Math.min(dueDay, daysInUtcMonth(pYear, pMonth))),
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
  await prisma.emailVerificationToken.deleteMany({ where: { userId: ownerId } });
  await prisma.refreshToken.deleteMany({ where: { userId: ownerId } });
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production environment');
  }

  const passwordHash = await argon2.hash(DEMO_PASSWORD, {
    type: argon2.argon2id,
  });

  const verifiedAt = new Date();

  // 1. Upsert Primary Landlord (Arabic RTL) & Secondary Landlord (English LTR for multi-tenant isolation testing)
  const primaryOwner = await prisma.user.upsert({
    where: { email: DEMO_PRIMARY_EMAIL },
    update: {
      emailVerifiedAt: verifiedAt,
      fullName: 'م. أحمد منصور',
      businessName: 'مكتب منصور لإدارة الأملاك',
      phone: '+201002345678',
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      passwordHash,
    },
    create: {
      email: DEMO_PRIMARY_EMAIL,
      emailVerifiedAt: verifiedAt,
      passwordHash,
      fullName: 'م. أحمد منصور',
      businessName: 'مكتب منصور لإدارة الأملاك',
      phone: '+201002345678',
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
    },
  });

  const secondaryOwner = await prisma.user.upsert({
    where: { email: DEMO_SECONDARY_EMAIL },
    update: {
      emailVerifiedAt: verifiedAt,
      fullName: 'Dr. Sara El-Shafei',
      phone: '+201229876543',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
      passwordHash,
    },
    create: {
      email: DEMO_SECONDARY_EMAIL,
      emailVerifiedAt: verifiedAt,
      passwordHash,
      fullName: 'Dr. Sara El-Shafei',
      phone: '+201229876543',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
    },
  });

  await clearOwnerData(primaryOwner.id);
  await clearOwnerData(secondaryOwner.id);

  // Subscriptions & Sample Billing Invoice
  const now = new Date();
  const periodStart = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const periodEnd = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);

  const primarySub = await prisma.subscription.create({
    data: {
      ownerId: primaryOwner.id,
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
      ownerId: primaryOwner.id,
      subscriptionId: primarySub.id,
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
      ownerId: secondaryOwner.id,
      plan: PlanCode.PRO,
      status: SubscriptionStatus.TRIALING,
      trialEndsAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: false,
      provider: 'paymob',
    },
  });

  // =========================================================================
  // PRIMARY LANDLORD PORTFOLIO (م. أحمد منصور)
  // =========================================================================

  // Properties
  const maadiBuilding = await prisma.property.create({
    data: {
      ownerId: primaryOwner.id,
      name: 'عمارة النيل السكنية - المعادي',
      propertyType: PropertyType.RESIDENTIAL_BUILDING,
      address: '18 شارع 9، ثكنات المعادي',
      city: 'القاهرة',
      district: 'المعادي',
      description:
        'عمارة سكنية مكونة من 4 طوابق ومحل تجاري أرضي قرب محطة مترو ثكنات المعادي.',
      status: PropertyStatus.ACTIVE,
    },
  });

  const nasrCityTower = await prisma.property.create({
    data: {
      ownerId: primaryOwner.id,
      name: 'برج المروة الإداري - مدينة نصر',
      propertyType: PropertyType.COMMERCIAL,
      address: '42 شارع عباس العقاد، المنطقة الأولى',
      city: 'القاهرة',
      district: 'مدينة نصر',
      description: 'وحدات إدارية ومكاتب شركات مجهزة بتكييف مركزي وأمن 24 ساعة.',
      status: PropertyStatus.ACTIVE,
    },
  });

  const alexArchivedFlat = await prisma.property.create({
    data: {
      ownerId: primaryOwner.id,
      name: 'شقة سيدي بشر البحرية - الإسكندرية',
      propertyType: PropertyType.APARTMENT,
      address: '75 طريق الجيش، كورنيش سيدي بشر',
      city: 'الإسكندرية',
      district: 'سيدي بشر',
      description: 'شقة مصيفية تم إيقاف تأجيرها مؤقتاً وأرشفتها مع حفظ سجلها المالي.',
      status: PropertyStatus.ARCHIVED,
    },
  });

  // Units under Maadi Building (5 units)
  const unitMaadi101 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitNumber: 'شقة 101',
      floor: '1',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('155.00'),
      notes: '3 غرف نوم وريسبشن قطعتين - عداد غاز وكهرباء كارت',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitMaadi201 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitNumber: 'شقة 201',
      floor: '2',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('160.00'),
      notes: 'تشطيب سوبر لوكس - واجهة أمامية على شارع 9',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitMaadi301 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitNumber: 'شقة 301 - دوبلكس',
      floor: '3-4',
      unitType: UnitType.DUPLEX,
      areaSqm: new Prisma.Decimal('245.00'),
      notes: 'دوبلكس عائلي بتراس واسع وجراج خاص',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitMaadiShop1 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitNumber: 'محل 1 - أرضي',
      floor: 'أرضي',
      unitType: UnitType.SHOP,
      areaSqm: new Prisma.Decimal('68.50'),
      notes: 'واجهة تجارية 6 متر مرخصة صيدلية / نشاط تجاري',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitMaadi401Vacant = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitNumber: 'شقة 401',
      floor: '4',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('155.00'),
      notes: 'شاغرة حالياً وتخضع لأعمال دهانات وصيانة سباكة بعد إخلاء المستأجر السابق',
      administrativeStatus: UnitAdministrativeStatus.MAINTENANCE,
    },
  });

  // Units under Nasr City Tower (3 units)
  const unitNasrOffice12 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: nasrCityTower.id,
      unitNumber: 'مكتب 12',
      floor: '3',
      unitType: UnitType.OFFICE,
      areaSqm: new Prisma.Decimal('115.00'),
      notes: 'مقسم زجاج سيكوريت + غرفة اجتماعات',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const unitNasrOffice14 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: nasrCityTower.id,
      unitNumber: 'مكتب 14',
      floor: '3',
      unitType: UnitType.OFFICE,
      areaSqm: new Prisma.Decimal('95.00'),
      notes: 'شاغر اليوم ومجهز لعقد جديد يبدأ يناير 2027 (مسودة عقد)',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: nasrCityTower.id,
      unitNumber: 'ستوديو إداري 5',
      floor: '1',
      unitType: UnitType.STUDIO,
      areaSqm: new Prisma.Decimal('58.00'),
      notes: 'وحدة شاغرة وجاهزة للتأجير الفوري',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  // Unit under Archived Alexandria Property
  const unitAlex1 = await prisma.unit.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: alexArchivedFlat.id,
      unitNumber: 'شقة 802',
      floor: '8',
      unitType: UnitType.APARTMENT,
      areaSqm: new Prisma.Decimal('130.00'),
      administrativeStatus: UnitAdministrativeStatus.ARCHIVED,
    },
  });

  // Tenants (7 realistic Egyptian tenant profiles)
  const tenantMohamed = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'محمد عبد الرحمن الشرقاوي',
      phone: '01012345678',
      email: 'm.elsharkawy@example.eg',
      notes: 'مهندس استشاري - ملتزم جداً بالسداد عبر إنستاباي يوم 3 إلى 5 شهرياً.',
    },
  });

  const tenantTarek = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'طارق السيد إبراهيم',
      phone: '01123456789',
      email: 'tarek.ibrahim@example.eg',
      notes: 'عليه متأخرات جزئية من إيجار نوفمبر وكامل إيجار ديسمبر 2026 - تم التواصل هاتفياً.',
    },
  });

  const tenantNoha = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'د. نهى كمال الدين',
      phone: '01098765432',
      email: 'noha.kamal@example.eg',
      notes: 'طبيبة استشارية - تدفع دفعات مقدمة ولديها ملحق زيادة إيجار اعتباراً من مارس 2027.',
    },
  });

  const tenantPharmacy = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'صيدلية الشفاء (د. حسام فؤاد)',
      phone: '01223344556',
      email: 'alshifa.pharmacy@example.eg',
      notes: 'عقد تجاري لمدة سنتين - سداد بتحويل بنكي للشركة.',
    },
  });

  const tenantKarimFormer = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'كريم وجدي عبد اللطيف',
      phone: '01551122334',
      email: 'karim.wagdy@example.eg',
      notes: 'مستأجر سابق لشقة 401 - أنهى العقد مبكراً بالتراضي نهاية سبتمبر 2026 وتم تسوية التأمين.',
    },
  });

  const tenantDeltaTech = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'شركة دلتا للحلول الرقمية (أ. رامي عادل)',
      phone: '01066778899',
      email: 'finance@deltatech.example.eg',
      notes: 'مستأجر مكتب 12 بمدينة نصر - ميعاد الاستحقاق يوم 15 من كل شهر.',
    },
  });

  const tenantYasserFuture = await prisma.tenant.create({
    data: {
      ownerId: primaryOwner.id,
      fullName: 'المحاسب ياسر حمدي محمود',
      phone: '01144556677',
      email: 'yasser.cpa@example.eg',
      notes: 'تم تجهيز مسودة عقد لمكتب 14 يبدأ 1 يناير 2027.',
    },
  });

  // =========================================================================
  // CASE 1: On-Time Full Payer (شقة 101 - المعادي, Jun 2026 .. May 2027, dueDay=5)
  // =========================================================================
  const lease101 = await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitId: unitMaadi101.id,
      tenantId: tenantMohamed.id,
      startDate: utcDate('2026-06-01'),
      endDate: utcDate('2027-05-31'),
      monthlyRent: new Prisma.Decimal('12000.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('24000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'عقد إيجار سكني سنوي - شامل صيانة المصعد في الإيجار',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: primaryOwner.id,
      leaseId: lease101.id,
      tenantId: tenantMohamed.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('24000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-05-28'),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: 'IP-DEP-20260528-101',
      reason: 'تحصيل مبلغ تأمين شهرين عند توقيع العقد',
      status: TransactionStatus.POSTED,
    },
  });

  const periods101 = generateMonthlyPeriods('2026-06-01', '2027-05-31', 5);
  for (const p of periods101) {
    const schedule = await prisma.rentSchedule.create({
      data: {
        ownerId: primaryOwner.id,
        leaseId: lease101.id,
        tenantId: tenantMohamed.id,
        unitId: unitMaadi101.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('12000.00'),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    // Pay all schedules from June 2026 through December 2026 on time via InstaPay
    if (dueIso <= '2026-12-05') {
      const payment = await prisma.payment.create({
        data: {
          ownerId: primaryOwner.id,
          tenantId: tenantMohamed.id,
          leaseId: lease101.id,
          amount: new Prisma.Decimal('12000.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.INSTAPAY,
          referenceNumber: `IP-101-${dueIso.replace(/-/g, '')}`,
          notes: `تحصيل إيجار شهر ${dueIso.slice(0, 7)} بالكامل عبر إنستاباي`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-101-${dueIso}`,
        },
      });

      await prisma.paymentAllocation.create({
        data: {
          ownerId: primaryOwner.id,
          paymentId: payment.id,
          rentScheduleId: schedule.id,
          amount: new Prisma.Decimal('12000.00'),
        },
      });
    }
  }

  // =========================================================================
  // CASE 2: Partial Payment + Overdue Arrears (شقة 201 - المعادي, Jul 2026 .. Jun 2027, dueDay=1)
  // Jul-Oct PAID; Nov PARTIALLY_PAID (8,000 paid / 5,500 overdue); Dec OVERDUE (13,500 unpaid)
  // Total Outstanding on 2026-12-12 = 19,000.00 EGP
  // =========================================================================
  const lease201 = await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitId: unitMaadi201.id,
      tenantId: tenantTarek.id,
      startDate: utcDate('2026-07-01'),
      endDate: utcDate('2027-06-30'),
      monthlyRent: new Prisma.Decimal('13500.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('27000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'مستحق الإيجار أول كل شهر ميلادي',
    },
  });

  await prisma.depositTransaction.create({
    data: {
      ownerId: primaryOwner.id,
      leaseId: lease201.id,
      tenantId: tenantTarek.id,
      type: DepositTransactionType.COLLECTION,
      amount: new Prisma.Decimal('27000.00'),
      currency: 'EGP',
      transactionDate: utcDate('2026-06-25'),
      paymentMethod: PaymentMethod.CASH,
      referenceNumber: 'CASH-DEP-201',
      reason: 'تأمين نقدي شهرين',
      status: TransactionStatus.POSTED,
    },
  });

  const periods201 = generateMonthlyPeriods('2026-07-01', '2027-06-30', 1);
  for (const p of periods201) {
    const schedule = await prisma.rentSchedule.create({
      data: {
        ownerId: primaryOwner.id,
        leaseId: lease201.id,
        tenantId: tenantTarek.id,
        unitId: unitMaadi201.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('13500.00'),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-10-01') {
      const payment = await prisma.payment.create({
        data: {
          ownerId: primaryOwner.id,
          tenantId: tenantTarek.id,
          leaseId: lease201.id,
          amount: new Prisma.Decimal('13500.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.CASH,
          referenceNumber: `CASH-201-${dueIso.replace(/-/g, '')}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-201-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: primaryOwner.id,
          paymentId: payment.id,
          rentScheduleId: schedule.id,
          amount: new Prisma.Decimal('13500.00'),
        },
      });
    } else if (dueIso === '2026-11-01') {
      // Partial payment of 8,000 EGP leaving 5,500 EGP overdue remainder
      const partialPayment = await prisma.payment.create({
        data: {
          ownerId: primaryOwner.id,
          tenantId: tenantTarek.id,
          leaseId: lease201.id,
          amount: new Prisma.Decimal('8000.00'),
          currency: 'EGP',
          paymentDate: utcDate('2026-11-10'),
          paymentMethod: PaymentMethod.CASH,
          referenceNumber: 'CASH-201-20261110-PART',
          notes: 'دفعة جزئية تحت حساب إيجار نوفمبر 2026 والباقي 5,500 ج.م متأخر',
          status: TransactionStatus.POSTED,
          idempotencyKey: 'seed-201-2026-11-partial',
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: primaryOwner.id,
          paymentId: partialPayment.id,
          rentScheduleId: schedule.id,
          amount: new Prisma.Decimal('8000.00'),
        },
      });
    }
    // 2026-12-01 remains 0 paid -> OVERDUE (13,500 EGP)
  }

  // =========================================================================
  // CASE 3: Month-End Clamping (dueDay = 31) + Rent Amendment + Advance Unallocated Credit
  // شقة 301 دوبلكس: Sep 2026..Feb 2027 @ 18,000 EGP; Mar 2027..Aug 2027 @ 20,000 EGP
  // =========================================================================
  const lease301 = await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitId: unitMaadi301.id,
      tenantId: tenantNoha.id,
      startDate: utcDate('2026-09-01'),
      endDate: utcDate('2027-08-31'),
      monthlyRent: new Prisma.Decimal('20000.00'),
      dueDay: 31,
      securityDeposit: new Prisma.Decimal('36000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'استحقاق نهاية كل شهر ميلادي (يوم 31 مع الضبط التلقائي لشهور 30 يوماً وفبراير)',
    },
  });

  await prisma.rentAmendment.create({
    data: {
      ownerId: primaryOwner.id,
      leaseId: lease301.id,
      effectiveFromPeriodStart: utcDate('2027-03-01'),
      previousRent: new Prisma.Decimal('18000.00'),
      newRent: new Prisma.Decimal('20000.00'),
      reason: 'ملحق تعديل القيمة الإيجارية للنصف الثاني من السنة المتفق عليه مع المستأجرة',
      createdByUserId: primaryOwner.id,
    },
  });

  const periods301 = generateMonthlyPeriods('2026-09-01', '2027-08-31', 31);
  const schedules301 = [];
  for (const p of periods301) {
    const pStartIso = formatUtcIso(p.periodStart);
    const amountForPeriod =
      pStartIso >= '2027-03-01' ? '20000.00' : '18000.00';
    const createdSchedule = await prisma.rentSchedule.create({
      data: {
        ownerId: primaryOwner.id,
        leaseId: lease301.id,
        tenantId: tenantNoha.id,
        unitId: unitMaadi301.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal(amountForPeriod),
        currency: 'EGP',
      },
    });
    schedules301.push(createdSchedule);
  }

  // Lump-sum advance Bank Transfer of 80,000 EGP on 2026-09-25 covering Sep, Oct, Nov, Dec (4 * 18,000 = 72,000)
  // leaving 8,000.00 EGP as Unallocated Lease Credit on lease301!
  const lumpSumAdvance = await prisma.payment.create({
    data: {
      ownerId: primaryOwner.id,
      tenantId: tenantNoha.id,
      leaseId: lease301.id,
      amount: new Prisma.Decimal('80000.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-09-25'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'CIB-TRF-20260925-8841',
      notes: 'تحويل بنكي مجمع يغطي 4 أشهر (سبتمبر - ديسمبر 2026) مع رصيد دائن مقدم 8,000 ج.م للعقد',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-301-advance-80k',
    },
  });

  for (const sched of schedules301.slice(0, 4)) {
    await prisma.paymentAllocation.create({
      data: {
        ownerId: primaryOwner.id,
        paymentId: lumpSumAdvance.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('18000.00'),
      },
    });
  }

  // =========================================================================
  // CASE 4: Commercial Shop + Reversed Erroneous Payment Audit Case (محل 1 - أرضي)
  // =========================================================================
  const leaseShop = await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitId: unitMaadiShop1.id,
      tenantId: tenantPharmacy.id,
      startDate: utcDate('2026-10-01'),
      endDate: utcDate('2028-09-30'),
      monthlyRent: new Prisma.Decimal('25000.00'),
      dueDay: 10,
      securityDeposit: new Prisma.Decimal('50000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'عقد إيجار تجاري لصيدلية الشفاء',
    },
  });

  const periodsShop = generateMonthlyPeriods('2026-10-01', '2027-06-30', 10);
  const schedulesShop = [];
  for (const p of periodsShop) {
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: primaryOwner.id,
        leaseId: leaseShop.id,
        tenantId: tenantPharmacy.id,
        unitId: unitMaadiShop1.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('25000.00'),
        currency: 'EGP',
      },
    });
    schedulesShop.push(sched);
  }

  // Oct & Nov paid cleanly
  for (const sched of schedulesShop.slice(0, 2)) {
    const dueIso = formatUtcIso(sched.dueDate);
    const pay = await prisma.payment.create({
      data: {
        ownerId: primaryOwner.id,
        tenantId: tenantPharmacy.id,
        leaseId: leaseShop.id,
        amount: new Prisma.Decimal('25000.00'),
        currency: 'EGP',
        paymentDate: sched.dueDate,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        referenceNumber: `NBE-SHOP-${dueIso.replace(/-/g, '')}`,
        status: TransactionStatus.POSTED,
        idempotencyKey: `seed-shop-${dueIso}`,
      },
    });
    await prisma.paymentAllocation.create({
      data: {
        ownerId: primaryOwner.id,
        paymentId: pay.id,
        rentScheduleId: sched.id,
        amount: new Prisma.Decimal('25000.00'),
      },
    });
  }

  // Dec 2026: Erroneous duplicate/wrong-amount entry REVERSED + clean replacement POSTED
  const decShopSchedule = schedulesShop[2]!;
  const reversedWrongPayment = await prisma.payment.create({
    data: {
      ownerId: primaryOwner.id,
      tenantId: tenantPharmacy.id,
      leaseId: leaseShop.id,
      amount: new Prisma.Decimal('20500.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-12-09'),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: 'IP-ERR-9901',
      notes: 'إدخال خاطئ للمبلغ قبل المراجعة',
      status: TransactionStatus.REVERSED,
      reversedAt: new Date('2026-12-09T14:20:00.000Z'),
      reversedByUserId: primaryOwner.id,
      reversalReason: 'تم إدخال مبلغ 20,500 بدلاً من 25,000 بطريق الخطأ؛ تم عكس العملية وتسجيل الإيصال الصحيح',
      idempotencyKey: 'seed-shop-dec-reversed',
    },
  });

  await prisma.paymentAllocation.create({
    data: {
      ownerId: primaryOwner.id,
      paymentId: reversedWrongPayment.id,
      rentScheduleId: decShopSchedule.id,
      amount: new Prisma.Decimal('20500.00'),
      isReversed: true,
      reversedAt: new Date('2026-12-09T14:20:00.000Z'),
    },
  });

  const cleanDecShopPayment = await prisma.payment.create({
    data: {
      ownerId: primaryOwner.id,
      tenantId: tenantPharmacy.id,
      leaseId: leaseShop.id,
      amount: new Prisma.Decimal('25000.00'),
      currency: 'EGP',
      paymentDate: utcDate('2026-12-10'),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      referenceNumber: 'NBE-SHOP-20261210-CORRECT',
      notes: 'تحصيل إيجار ديسمبر 2026 الصحيح بعد عكس القيد الخاطئ',
      status: TransactionStatus.POSTED,
      idempotencyKey: 'seed-shop-dec-clean',
    },
  });

  await prisma.paymentAllocation.create({
    data: {
      ownerId: primaryOwner.id,
      paymentId: cleanDecShopPayment.id,
      rentScheduleId: decShopSchedule.id,
      amount: new Prisma.Decimal('25000.00'),
    },
  });

  // =========================================================================
  // CASE 5: Early-Terminated Lease + Voided Future Schedules + Deposit Deduction & Refund (شقة 401)
  // =========================================================================
  const lease401Terminated = await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: maadiBuilding.id,
      unitId: unitMaadi401Vacant.id,
      tenantId: tenantKarimFormer.id,
      startDate: utcDate('2026-04-01'),
      endDate: utcDate('2027-03-31'),
      monthlyRent: new Prisma.Decimal('10000.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('20000.00'),
      currency: 'EGP',
      status: LeaseStatus.TERMINATED,
      terminatedAt: utcDate('2026-09-30'),
      terminationReason: 'إنهاء مبكر بالتراضي نظراً لسفر المستأجر للعمل بالخارج',
    },
  });

  await prisma.depositTransaction.createMany({
    data: [
      {
        ownerId: primaryOwner.id,
        leaseId: lease401Terminated.id,
        tenantId: tenantKarimFormer.id,
        type: DepositTransactionType.COLLECTION,
        amount: new Prisma.Decimal('20000.00'),
        currency: 'EGP',
        transactionDate: utcDate('2026-03-28'),
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: 'IP-DEP-401-IN',
        reason: 'تحصيل تأمين بداية العقد',
        status: TransactionStatus.POSTED,
      },
      {
        ownerId: primaryOwner.id,
        leaseId: lease401Terminated.id,
        tenantId: tenantKarimFormer.id,
        type: DepositTransactionType.DEDUCTION,
        amount: new Prisma.Decimal('3500.00'),
        currency: 'EGP',
        transactionDate: utcDate('2026-10-02'),
        paymentMethod: PaymentMethod.OTHER,
        reason: 'خصم تكلفة إعادة دهان غرفتين وصيانة محابس السباكة عند الاستلام',
        status: TransactionStatus.POSTED,
      },
      {
        ownerId: primaryOwner.id,
        leaseId: lease401Terminated.id,
        tenantId: tenantKarimFormer.id,
        type: DepositTransactionType.REFUND,
        amount: new Prisma.Decimal('16500.00'),
        currency: 'EGP',
        transactionDate: utcDate('2026-10-03'),
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: 'IP-DEP-401-REFUND',
        reason: 'رد صافي مبلغ التأمين للمستأجر بعد خصم تلفيات التسليم',
        status: TransactionStatus.POSTED,
      },
    ],
  });

  const periods401 = generateMonthlyPeriods('2026-04-01', '2027-03-31', 5);
  for (const p of periods401) {
    const pStartIso = formatUtcIso(p.periodStart);
    const isAfterTermination = pStartIso > '2026-09-30';
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: primaryOwner.id,
        leaseId: lease401Terminated.id,
        tenantId: tenantKarimFormer.id,
        unitId: unitMaadi401Vacant.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('10000.00'),
        currency: 'EGP',
        isVoided: isAfterTermination,
        voidedAt: isAfterTermination
          ? new Date('2026-09-30T18:00:00.000Z')
          : null,
        voidReason: isAfterTermination
          ? 'ملغى تلقائياً بسبب الإنهاء المبكر للعقد بتاريخ 2026-09-30'
          : null,
      },
    });

    if (!isAfterTermination) {
      const pay = await prisma.payment.create({
        data: {
          ownerId: primaryOwner.id,
          tenantId: tenantKarimFormer.id,
          leaseId: lease401Terminated.id,
          amount: new Prisma.Decimal('10000.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.INSTAPAY,
          referenceNumber: `IP-401-${pStartIso.slice(0, 7)}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-401-${pStartIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: primaryOwner.id,
          paymentId: pay.id,
          rentScheduleId: sched.id,
          amount: new Prisma.Decimal('10000.00'),
        },
      });
    }
  }

  // =========================================================================
  // CASE 6: Nasr City Commercial Office (Upcoming due on 15th of current month)
  // + Draft Future Lease on Office 14 + Expired Historical Lease on Archived Alex Flat
  // =========================================================================
  const leaseNasr12 = await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: nasrCityTower.id,
      unitId: unitNasrOffice12.id,
      tenantId: tenantDeltaTech.id,
      startDate: utcDate('2026-10-01'),
      endDate: utcDate('2027-09-30'),
      monthlyRent: new Prisma.Decimal('22000.00'),
      dueDay: 15,
      securityDeposit: new Prisma.Decimal('44000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
      notes: 'استحقاق يوم 15 من كل شهر - قسط ديسمبر قادم خلال أيام',
    },
  });

  const periodsNasr12 = generateMonthlyPeriods('2026-10-01', '2027-09-30', 15);
  for (const p of periodsNasr12) {
    const sched = await prisma.rentSchedule.create({
      data: {
        ownerId: primaryOwner.id,
        leaseId: leaseNasr12.id,
        tenantId: tenantDeltaTech.id,
        unitId: unitNasrOffice12.id,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        amountDue: new Prisma.Decimal('22000.00'),
        currency: 'EGP',
      },
    });

    const dueIso = formatUtcIso(p.dueDate);
    if (dueIso <= '2026-11-15') {
      const pay = await prisma.payment.create({
        data: {
          ownerId: primaryOwner.id,
          tenantId: tenantDeltaTech.id,
          leaseId: leaseNasr12.id,
          amount: new Prisma.Decimal('22000.00'),
          currency: 'EGP',
          paymentDate: p.dueDate,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          referenceNumber: `QNB-NASR12-${dueIso.replace(/-/g, '')}`,
          status: TransactionStatus.POSTED,
          idempotencyKey: `seed-nasr12-${dueIso}`,
        },
      });
      await prisma.paymentAllocation.create({
        data: {
          ownerId: primaryOwner.id,
          paymentId: pay.id,
          rentScheduleId: sched.id,
          amount: new Prisma.Decimal('22000.00'),
        },
      });
    }
  }

  // Draft future lease on Office 14 (unit must remain VACANT today)
  await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: nasrCityTower.id,
      unitId: unitNasrOffice14.id,
      tenantId: tenantYasserFuture.id,
      startDate: utcDate('2027-01-01'),
      endDate: utcDate('2027-12-31'),
      monthlyRent: new Prisma.Decimal('17500.00'),
      dueDay: 5,
      securityDeposit: new Prisma.Decimal('35000.00'),
      currency: 'EGP',
      status: LeaseStatus.DRAFT,
      notes: 'مسودة عقد بانتظار توقيع النسخة الورقية واستلام التأمين',
    },
  });

  // Historical EXPIRED lease on archived Alexandria property
  await prisma.lease.create({
    data: {
      ownerId: primaryOwner.id,
      propertyId: alexArchivedFlat.id,
      unitId: unitAlex1.id,
      tenantId: tenantKarimFormer.id,
      startDate: utcDate('2025-06-01'),
      endDate: utcDate('2025-09-30'),
      monthlyRent: new Prisma.Decimal('15000.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('15000.00'),
      currency: 'EGP',
      status: LeaseStatus.EXPIRED,
      notes: 'عقد موسم صيف 2025 المنتهي',
    },
  });

  // =========================================================================
  // EXPENSES (Property-level & Unit-level + Reversed duplicate expense)
  // =========================================================================
  await prisma.expense.createMany({
    data: [
      {
        ownerId: primaryOwner.id,
        propertyId: maadiBuilding.id,
        unitId: null,
        amount: new Prisma.Decimal('2800.00'),
        currency: 'EGP',
        category: ExpenseCategory.MAINTENANCE,
        description: 'صيانة دورية شهرية لمصعد العمارة وتغيير كابل اللوحة',
        expenseDate: utcDate('2026-12-03'),
        paymentMethod: PaymentMethod.INSTAPAY,
        vendor: 'الشركة الهندسية للمصاعد',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-exp-maadi-elevator-dec',
      },
      {
        ownerId: primaryOwner.id,
        propertyId: maadiBuilding.id,
        unitId: unitMaadi401Vacant.id,
        amount: new Prisma.Decimal('4200.00'),
        currency: 'EGP',
        category: ExpenseCategory.REPAIRS,
        description: 'تجديد سباكة الحمام ودهانات شقة 401 لتجهيزها للتأجير',
        expenseDate: utcDate('2026-12-07'),
        paymentMethod: PaymentMethod.CASH,
        vendor: 'الأسطى محمود حسن للمقاولات',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-exp-maadi-401-repairs',
      },
      {
        ownerId: primaryOwner.id,
        propertyId: maadiBuilding.id,
        unitId: null,
        amount: new Prisma.Decimal('1150.00'),
        currency: 'EGP',
        category: ExpenseCategory.UTILITIES,
        description: 'فاتورة كهرباء السلم وموتور المياه لشهر ديسمبر',
        expenseDate: utcDate('2026-12-08'),
        paymentMethod: PaymentMethod.CASH,
        vendor: 'شركة جنوب القاهرة لتوزيع الكهرباء',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-exp-maadi-elec-dec',
      },
      {
        ownerId: primaryOwner.id,
        propertyId: nasrCityTower.id,
        unitId: null,
        amount: new Prisma.Decimal('3500.00'),
        currency: 'EGP',
        category: ExpenseCategory.PROPERTY_FEES,
        description: 'حصة اتحاد الشاغلين وأمن ونظافة برج المروة - ديسمبر 2026',
        expenseDate: utcDate('2026-12-05'),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        vendor: 'اتحاد شاغلي برج المروة',
        status: TransactionStatus.POSTED,
        idempotencyKey: 'seed-exp-nasr-hoa-dec',
      },
      {
        ownerId: primaryOwner.id,
        propertyId: maadiBuilding.id,
        unitId: null,
        amount: new Prisma.Decimal('2800.00'),
        currency: 'EGP',
        category: ExpenseCategory.MAINTENANCE,
        description: 'تكرار بالخطأ لفاتورة صيانة المصعد (تم عكسها)',
        expenseDate: utcDate('2026-12-03'),
        paymentMethod: PaymentMethod.INSTAPAY,
        vendor: 'الشركة الهندسية للمصاعد',
        status: TransactionStatus.REVERSED,
        reversedAt: new Date('2026-12-03T16:10:00.000Z'),
        reversedByUserId: primaryOwner.id,
        reversalReason: 'قيد مكرر لنفس فاتورة صيانة المصعد',
        idempotencyKey: 'seed-exp-maadi-elevator-dup-rev',
      },
    ],
  });

  // Audit Log sample entries for seeded financial events
  await prisma.auditLog.createMany({
    data: [
      {
        ownerId: primaryOwner.id,
        actorUserId: primaryOwner.id,
        entityType: 'LEASE',
        entityId: lease301.id,
        action: AuditAction.AMEND_RENT,
        beforeSnapshot: { monthlyRent: '18000.00' },
        afterSnapshot: {
          monthlyRent: '20000.00',
          effectiveFromPeriodStart: '2027-03-01',
        },
        reason: 'ملحق تعديل القيمة الإيجارية للنصف الثاني من السنة',
      },
      {
        ownerId: primaryOwner.id,
        actorUserId: primaryOwner.id,
        entityType: 'PAYMENT',
        entityId: reversedWrongPayment.id,
        action: AuditAction.REVERSE,
        beforeSnapshot: { status: 'POSTED', amount: '20500.00' },
        afterSnapshot: { status: 'REVERSED', amount: '20500.00' },
        reason: reversedWrongPayment.reversalReason,
      },
      {
        ownerId: primaryOwner.id,
        actorUserId: primaryOwner.id,
        entityType: 'LEASE',
        entityId: lease401Terminated.id,
        action: AuditAction.TERMINATE,
        beforeSnapshot: { status: 'ACTIVE' },
        afterSnapshot: { status: 'TERMINATED', terminatedAt: '2026-09-30' },
        reason: lease401Terminated.terminationReason,
      },
    ],
  });

  // =========================================================================
  // SECONDARY LANDLORD PORTFOLIO (Dr. Sara El-Shafei — Isolation Test Account)
  // =========================================================================
  const zayedVilla = await prisma.property.create({
    data: {
      ownerId: secondaryOwner.id,
      name: 'Al-Yasmeen Villa — Sheikh Zayed',
      propertyType: PropertyType.VILLA,
      address: 'Villa 24, District 8, Sheikh Zayed City',
      city: 'Giza',
      district: 'Sheikh Zayed',
      description: 'Standalone residential villa leased to an expat family.',
      status: PropertyStatus.ACTIVE,
    },
  });

  const zayedUnit = await prisma.unit.create({
    data: {
      ownerId: secondaryOwner.id,
      propertyId: zayedVilla.id,
      unitNumber: 'Villa-24',
      floor: 'G+1',
      unitType: UnitType.VILLA,
      areaSqm: new Prisma.Decimal('380.00'),
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
    },
  });

  const zayedTenant = await prisma.tenant.create({
    data: {
      ownerId: secondaryOwner.id,
      fullName: 'Omar Khaled Mansour',
      phone: '01005558899',
      email: 'omar.khaled@example.eg',
    },
  });

  await prisma.lease.create({
    data: {
      ownerId: secondaryOwner.id,
      propertyId: zayedVilla.id,
      unitId: zayedUnit.id,
      tenantId: zayedTenant.id,
      startDate: utcDate('2026-08-01'),
      endDate: utcDate('2027-07-31'),
      monthlyRent: new Prisma.Decimal('45000.00'),
      dueDay: 1,
      securityDeposit: new Prisma.Decimal('90000.00'),
      currency: 'EGP',
      status: LeaseStatus.ACTIVE,
    },
  });

  console.log('✅ Seed completed successfully!');
  console.log(`   Primary Landlord (AR):   ${DEMO_PRIMARY_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`   Secondary Landlord (EN): ${DEMO_SECONDARY_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
