import { vi } from 'vitest';
import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PrismaService } from '@/database/prisma.service.js';
import type { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { RentSchedulesService } from './rent-schedules.service.js';

describe('RentSchedulesService — Row-Level Locking (C2)', () => {
  const ownerId = '11111111-1111-4111-8111-111111111111';
  const leaseId = '22222222-2222-4222-8222-222222222222';
  const scheduleId = '33333333-3333-4333-8333-333333333333';

  it('locks parent Lease and RentSchedule FOR UPDATE inside $transaction before checking active allocations on voidSchedule', async () => {
    const callOrder: string[] = [];

    const tx = {
      $queryRaw: vi.fn(async (strings: TemplateStringsArray) => {
        const sql = strings.join(' ');
        if (sql.includes('FROM "leases"')) {
          callOrder.push('lock:lease');
        } else if (sql.includes('FROM "rent_schedules"')) {
          callOrder.push('lock:schedule');
        }
        return [{ id: leaseId }];
      }),
      rentSchedule: {
        findFirst: vi
          .fn()
          .mockImplementationOnce(async () => {
            callOrder.push('lookup:schedule');
            return { id: scheduleId, leaseId };
          })
          .mockImplementationOnce(async () => {
            callOrder.push('load:allocations');
            // Simulate concurrent payment allocation already committed before lock acquired
            return {
              id: scheduleId,
              leaseId,
              isVoided: false,
              allocations: [
                {
                  amount: new Prisma.Decimal('5000.00'),
                  isReversed: false,
                  payment: { status: 'POSTED' },
                },
              ],
            };
          }),
        update: vi.fn(),
      },
    };

    const prisma = {
      $transaction: vi.fn(async (cb: (client: typeof tx) => unknown) =>
        cb(tx),
      ),
    } as unknown as PrismaService;

    const auditLogs = {
      record: vi.fn(),
    } as unknown as AuditLogsService;

    const service = new RentSchedulesService(prisma, auditLogs);

    await expect(
      service.voidSchedule(ownerId, 'Africa/Cairo', scheduleId, {
        reason: 'Attempted void while concurrent payment allocated',
      }),
    ).rejects.toThrow(ConflictException);

    expect(callOrder).toEqual([
      'lookup:schedule',
      'lock:lease',
      'lock:schedule',
      'load:allocations',
    ]);
    expect(tx.rentSchedule.update).not.toHaveBeenCalled();
  });
});
