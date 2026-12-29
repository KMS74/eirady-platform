import { ExpenseCategory } from '@eirady/shared';
import {
  buildExpenseCategoryBreakdown,
  buildMonthlyCashFlowSeries,
  computeRatePercent,
  diffCalendarDays,
  enumerateMonthsBetween,
  summarizePeriodFinancials,
} from './financial-reporting-engine.js';
import {
  generateStyledXlsxBuffer,
  generateUtf8BomCsv,
  type ExportColumnDef,
} from './report-exporter.js';

describe('FinancialReportingEngine (Decimal financial accuracy)', () => {
  it('computes expected, collected, outstanding, overdue, expenses, net cash flow, and collection rate while excluding reversed and voided records', () => {
    const result = summarizePeriodFinancials({
      fromDate: '2026-03-01',
      toDate: '2026-03-31',
      asOfDate: '2026-03-20',
      schedules: [
        // Prior overdue schedule (unpaid remainder 3,000)
        {
          dueDateIso: '2026-02-05',
          amountDue: '10000.00',
          validAllocated: '7000.00',
          isVoided: false,
        },
        // Current month schedule paid in full
        {
          dueDateIso: '2026-03-01',
          amountDue: '12000.00',
          validAllocated: '12000.00',
          isVoided: false,
        },
        // Current month schedule partially paid & overdue as of March 20
        {
          dueDateIso: '2026-03-10',
          amountDue: '8000.00',
          validAllocated: '2000.00',
          isVoided: false,
        },
        // Current month schedule due on March 20 (due today: outstanding, NOT overdue)
        {
          dueDateIso: '2026-03-20',
          amountDue: '5000.00',
          validAllocated: '0.00',
          isVoided: false,
        },
        // Voided schedule must NEVER contribute to expected or outstanding
        {
          dueDateIso: '2026-03-15',
          amountDue: '9999.00',
          validAllocated: '0.00',
          isVoided: true,
        },
      ],
      payments: [
        // Posted March payment
        {
          paymentDateIso: '2026-03-02',
          amount: '15000.50',
          isReversed: false,
        },
        // Reversed March payment must NEVER count
        {
          paymentDateIso: '2026-03-05',
          amount: '50000.00',
          isReversed: true,
        },
        // February payment outside window
        {
          paymentDateIso: '2026-02-10',
          amount: '7000.00',
          isReversed: false,
        },
      ],
      expenses: [
        {
          expenseDateIso: '2026-03-04',
          amount: '2500.25',
          category: ExpenseCategory.MAINTENANCE,
          isReversed: false,
        },
        // Reversed expense must NEVER count
        {
          expenseDateIso: '2026-03-06',
          amount: '9000.00',
          category: ExpenseCategory.REPAIRS,
          isReversed: true,
        },
      ],
    });

    // Expected in March = 12000 + 8000 + 5000 = 25000.00
    expect(result.expectedRent.toFixed(2)).toBe('25000.00');
    // Allocated for March schedules = 12000 + 2000 + 0 = 14000.00 -> 56.0%
    expect(result.allocatedForPeriod.toFixed(2)).toBe('14000.00');
    expect(result.collectionRate).toBe(56);
    // Cash collected in March = 15000.50
    expect(result.collectedRent.toFixed(2)).toBe('15000.50');
    // Outstanding as of March 20 = 3000 (Feb) + 6000 (Mar 10) + 5000 (Mar 20) = 14000.00
    expect(result.outstandingRent.toFixed(2)).toBe('14000.00');
    // Overdue strictly before March 20 = 3000 (Feb) + 6000 (Mar 10) = 9000.00
    expect(result.overdueRent.toFixed(2)).toBe('9000.00');
    // Valid expenses in March = 2500.25
    expect(result.totalExpenses.toFixed(2)).toBe('2500.25');
    // Net cash flow = 15000.50 - 2500.25 = 12500.25
    expect(result.netCashFlow.toFixed(2)).toBe('12500.25');
  });

  it('builds a zero-filled monthly cash flow series across multiple months', () => {
    expect(enumerateMonthsBetween('2026-01-15', '2026-04-02')).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
    ]);

    const series = buildMonthlyCashFlowSeries({
      fromDate: '2026-01-01',
      toDate: '2026-03-31',
      schedules: [
        {
          dueDateIso: '2026-01-05',
          amountDue: '10000.00',
          validAllocated: '10000.00',
          isVoided: false,
        },
      ],
      payments: [
        { paymentDateIso: '2026-01-05', amount: '10000.00', isReversed: false },
        { paymentDateIso: '2026-03-10', amount: '4000.00', isReversed: false },
      ],
      expenses: [
        {
          expenseDateIso: '2026-03-12',
          amount: '5500.00',
          category: ExpenseCategory.REPAIRS,
          isReversed: false,
        },
      ],
    });

    expect(series).toEqual([
      {
        month: '2026-01',
        expectedRent: '10000.00',
        collectedRent: '10000.00',
        expenses: '0.00',
        netCashFlow: '10000.00',
        collectionRate: 100,
      },
      {
        month: '2026-02',
        expectedRent: '0.00',
        collectedRent: '0.00',
        expenses: '0.00',
        netCashFlow: '0.00',
        collectionRate: 0,
      },
      {
        month: '2026-03',
        expectedRent: '0.00',
        collectedRent: '4000.00',
        expenses: '5500.00',
        netCashFlow: '-1500.00',
        collectionRate: 0,
      },
    ]);
  });

  it('computes expense category breakdowns excluding reversed expenses and handles zero division', () => {
    expect(computeRatePercent(100, 0)).toBe(0);
    expect(diffCalendarDays('2026-03-01', '2026-03-15')).toBe(14);

    const breakdown = buildExpenseCategoryBreakdown([
      {
        expenseDateIso: '2026-03-01',
        amount: '3000.00',
        category: ExpenseCategory.MAINTENANCE,
        isReversed: false,
      },
      {
        expenseDateIso: '2026-03-02',
        amount: '1000.00',
        category: ExpenseCategory.UTILITIES,
        isReversed: false,
      },
      {
        expenseDateIso: '2026-03-03',
        amount: '5000.00',
        category: ExpenseCategory.REPAIRS,
        isReversed: true,
      },
    ]);

    expect(breakdown).toEqual([
      {
        category: ExpenseCategory.MAINTENANCE,
        totalAmount: '3000.00',
        count: 1,
        sharePercent: 75,
      },
      {
        category: ExpenseCategory.UTILITIES,
        totalAmount: '1000.00',
        count: 1,
        sharePercent: 25,
      },
    ]);
  });

  it('generates UTF-8 BOM CSV with formula-injection protection and valid XLSX workbooks', async () => {
    interface SampleRow {
      name: string;
      amount: string;
    }

    const columns: ExportColumnDef<SampleRow>[] = [
      {
        key: 'name',
        headerEn: 'Tenant',
        headerAr: 'المستأجر',
        value: (r) => r.name,
      },
      {
        key: 'amount',
        headerEn: 'Amount (EGP)',
        headerAr: 'المبلغ (ج.م)',
        isCurrency: true,
        value: (r) => r.amount,
      },
    ];

    const rows: SampleRow[] = [
      { name: 'أحمد منصور', amount: '12500.00' },
      { name: '=CMD|calc', amount: '-500.00' },
    ];

    const csvBuf = generateUtf8BomCsv(columns, rows, 'ar');
    const csvText = csvBuf.toString('utf8');
    expect(csvText.startsWith('\uFEFF')).toBe(true);
    expect(csvText).toContain('المستأجر,المبلغ (ج.م)');
    expect(csvText).toContain("'=CMD|calc,-500.00");

    const xlsxBuf = await generateStyledXlsxBuffer({
      sheetName: 'تقرير التحصيل',
      columns,
      rows,
      locale: 'ar',
    });
    // XLSX files are ZIP archives starting with PK\x03\x04
    expect(xlsxBuf.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(xlsxBuf.length).toBeGreaterThan(1000);
  });
});
