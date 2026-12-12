import { NotificationType } from '@pms/shared';
import { buildScheduleNotificationDrafts } from './notification-generator';

describe('NotificationGenerator (due soon, due today, overdue alerts)', () => {
  it('classifies overdue (incl. partial), due today, and due-soon schedules while ignoring paid, voided, and distant schedules', () => {
    const drafts = buildScheduleNotificationDrafts(
      [
        // Overdue partial schedule
        {
          scheduleId: 'sched-overdue',
          leaseId: 'lease-1',
          tenantName: 'محمود كريم',
          propertyName: 'عمارة المعادي',
          unitNumber: 'A-101',
          dueDateIso: '2026-03-01',
          amountDue: '10000.00',
          validAllocated: '4000.00',
          isVoided: false,
        },
        // Due today
        {
          scheduleId: 'sched-today',
          leaseId: 'lease-2',
          tenantName: 'سارة علي',
          propertyName: 'عمارة المعادي',
          unitNumber: 'A-102',
          dueDateIso: '2026-03-10',
          amountDue: '8000.00',
          validAllocated: '0.00',
          isVoided: false,
        },
        // Due in 3 days -> DUE_SOON
        {
          scheduleId: 'sched-soon',
          leaseId: 'lease-3',
          tenantName: 'طارق حسن',
          propertyName: 'برج مدينة نصر',
          unitNumber: 'B-201',
          dueDateIso: '2026-03-13',
          amountDue: '6500.00',
          validAllocated: '0.00',
          isVoided: false,
        },
        // Due in 10 days -> outside 3-day window
        {
          scheduleId: 'sched-far',
          leaseId: 'lease-4',
          tenantName: 'عمر فتحي',
          propertyName: 'برج مدينة نصر',
          unitNumber: 'B-202',
          dueDateIso: '2026-03-20',
          amountDue: '7000.00',
          validAllocated: '0.00',
          isVoided: false,
        },
        // Paid overdue -> must be skipped
        {
          scheduleId: 'sched-paid',
          leaseId: 'lease-5',
          tenantName: 'يوسف سامي',
          propertyName: 'عمارة المعادي',
          unitNumber: 'A-103',
          dueDateIso: '2026-02-01',
          amountDue: '5000.00',
          validAllocated: '5000.00',
          isVoided: false,
        },
        // Voided overdue -> must be skipped
        {
          scheduleId: 'sched-voided',
          leaseId: 'lease-6',
          tenantName: 'كريم ناصر',
          propertyName: 'عمارة المعادي',
          unitNumber: 'A-104',
          dueDateIso: '2026-02-01',
          amountDue: '5000.00',
          validAllocated: '0.00',
          isVoided: true,
        },
      ],
      '2026-03-10',
      3,
    );

    expect(drafts).toHaveLength(3);
    expect(drafts[0]!.type).toBe(NotificationType.RENT_OVERDUE);
    expect(drafts[0]!.entityId).toBe('sched-overdue');
    expect(drafts[0]!.bodyEn).toContain('6000.00 EGP');
    expect(drafts[0]!.bodyAr).toContain('6000.00 ج.م');

    expect(drafts[1]!.type).toBe(NotificationType.RENT_DUE_TODAY);
    expect(drafts[1]!.entityId).toBe('sched-today');

    expect(drafts[2]!.type).toBe(NotificationType.RENT_DUE_SOON);
    expect(drafts[2]!.entityId).toBe('sched-soon');
  });
});
