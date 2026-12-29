import { vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  LeaseStatus,
  PropertyStatus,
  TransactionStatus,
  UnitAdministrativeStatus,
} from '@prisma/client';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { MailService } from '@/modules/mail/mail.service.js';
import { UsersService } from './users.service.js';

describe('UsersService.getOnboardingStatus', () => {
  const userId = 'owner-1';

  async function createService() {
    const prisma = {
      user: { findUnique: vi.fn() },
      property: { count: vi.fn() },
      unit: { count: vi.fn() },
      tenant: { count: vi.fn() },
      lease: { count: vi.fn() },
      payment: { count: vi.fn() },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditLogsService, useValue: { record: vi.fn() } },
        { provide: MailService, useValue: { sendPasswordChangedEmail: vi.fn() } },
      ],
    }).compile();

    const service = moduleRef.get(UsersService);
    return { service, prisma };
  }

  it('excludes archived properties and archived/parent-archived units when computing onboarding status', async () => {
    const { service, prisma } = await createService();
    prisma.user.findUnique.mockResolvedValue({
      emailVerifiedAt: new Date('2026-12-19T10:00:00Z'),
      businessName: null,
      onboardingDismissedAt: null,
    });
    prisma.property.count.mockResolvedValue(1);
    prisma.unit.count.mockResolvedValue(1);
    prisma.tenant.count.mockResolvedValue(0);
    prisma.lease.count.mockResolvedValue(0);
    prisma.payment.count.mockResolvedValue(0);

    const status = await service.getOnboardingStatus(userId);

    expect(prisma.property.count).toHaveBeenCalledWith({
      where: {
        ownerId: userId,
        status: { not: PropertyStatus.ARCHIVED },
      },
    });
    expect(prisma.unit.count).toHaveBeenCalledWith({
      where: {
        ownerId: userId,
        administrativeStatus: { not: UnitAdministrativeStatus.ARCHIVED },
        property: { status: { not: PropertyStatus.ARCHIVED } },
      },
    });
    expect(prisma.lease.count).toHaveBeenCalledWith({
      where: { ownerId: userId, status: LeaseStatus.ACTIVE },
    });
    expect(prisma.payment.count).toHaveBeenCalledWith({
      where: { ownerId: userId, status: TransactionStatus.POSTED },
    });

    expect(status.completedCount).toBe(3);
    expect(status.steps.find((s) => s.key === 'add_property')?.completed).toBe(
      true,
    );
    expect(status.steps.find((s) => s.key === 'add_unit')?.completed).toBe(
      true,
    );
  });

  it('marks add_property and add_unit as incomplete once active counts drop to zero', async () => {
    const { service, prisma } = await createService();
    prisma.user.findUnique.mockResolvedValue({
      emailVerifiedAt: new Date('2026-12-19T10:00:00Z'),
      businessName: null,
      onboardingDismissedAt: null,
    });
    prisma.property.count.mockResolvedValue(0);
    prisma.unit.count.mockResolvedValue(0);
    prisma.tenant.count.mockResolvedValue(0);
    prisma.lease.count.mockResolvedValue(0);
    prisma.payment.count.mockResolvedValue(0);

    const status = await service.getOnboardingStatus(userId);

    expect(status.completedCount).toBe(1);
    expect(status.percentComplete).toBe(14);
    expect(status.steps.find((s) => s.key === 'verify_email')?.completed).toBe(
      true,
    );
    expect(status.steps.find((s) => s.key === 'add_property')?.completed).toBe(
      false,
    );
    expect(status.steps.find((s) => s.key === 'add_unit')?.completed).toBe(
      false,
    );
  });

  it('throws NotFoundException if user does not exist', async () => {
    const { service, prisma } = await createService();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.property.count.mockResolvedValue(0);
    prisma.unit.count.mockResolvedValue(0);
    prisma.tenant.count.mockResolvedValue(0);
    prisma.lease.count.mockResolvedValue(0);
    prisma.payment.count.mockResolvedValue(0);

    await expect(service.getOnboardingStatus(userId)).rejects.toThrow(
      NotFoundException,
    );
  });
});
