import { vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailDispatchService } from './email-dispatch.service.js';
import { MailService } from './mail.service.js';

describe('EmailDispatchService', () => {
  const mockPrisma = {
    emailDispatch: {
      create: vi.fn(),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };

  const mockMailService = {
    sendBillingLifecycleEmail: vi
      .fn()
      .mockResolvedValue({ messageId: 'msg-1' }),
  };

  const mockConfig = {
    get: vi.fn((key: string) => {
      if (key === 'NODE_ENV') return 'test';
      if (key === 'ENABLE_NOTIFICATIONS_WORKER') return false;
      return undefined;
    }),
  };

  let service: EmailDispatchService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new EmailDispatchService(
      mockPrisma as unknown as PrismaService,
      mockMailService as unknown as MailService,
      mockConfig as unknown as ConfigService<never, true>,
    );
  });

  it('inserts dedupe row and dispatches email on first occurrence', async () => {
    mockPrisma.emailDispatch.create.mockResolvedValueOnce({ id: 'ed-1' });

    const res = await service.dispatchLifecycleEmailOnce({
      ownerId: 'owner-1',
      to: 'landlord@example.eg',
      fullName: 'Ahmed',
      locale: 'ar',
      kind: 'TRIAL_ENDING_3D',
      dedupeKey: 'sub-1:2026-12-22',
    });

    expect(res).toEqual({ dispatched: true });
    expect(mockPrisma.emailDispatch.create).toHaveBeenCalledTimes(1);
    expect(mockMailService.sendBillingLifecycleEmail).toHaveBeenCalledTimes(1);
  });

  it('skips sending when unique constraint P2002 indicates duplicate dispatch', async () => {
    const duplicateError = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '6.19.3' },
    );
    mockPrisma.emailDispatch.create.mockRejectedValueOnce(duplicateError);

    const res = await service.dispatchLifecycleEmailOnce({
      ownerId: 'owner-1',
      to: 'landlord@example.eg',
      fullName: 'Ahmed',
      locale: 'ar',
      kind: 'TRIAL_ENDING_3D',
      dedupeKey: 'sub-1:2026-12-22',
    });

    expect(res).toEqual({ dispatched: false });
    expect(mockMailService.sendBillingLifecycleEmail).not.toHaveBeenCalled();
  });

  it('rolls back the dedupe record when direct fallback email delivery fails so future retries can succeed (H7)', async () => {
    mockPrisma.emailDispatch.create.mockResolvedValueOnce({ id: 'ed-fail' });
    mockMailService.sendBillingLifecycleEmail.mockRejectedValueOnce(
      new Error('SMTP temporary failure'),
    );

    const res = await service.dispatchLifecycleEmailOnce({
      ownerId: 'owner-1',
      to: 'landlord@example.eg',
      fullName: 'Ahmed',
      locale: 'ar',
      kind: 'TRIAL_ENDING_1D',
      dedupeKey: 'sub-1:2026-12-24',
    });

    expect(res).toEqual({ dispatched: false });
    expect(mockPrisma.emailDispatch.deleteMany).toHaveBeenCalledWith({
      where: {
        ownerId: 'owner-1',
        kind: 'TRIAL_ENDING_1D',
        dedupeKey: 'sub-1:2026-12-24',
      },
    });
  });
});
