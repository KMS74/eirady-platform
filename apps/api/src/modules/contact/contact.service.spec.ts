import { type Mock, vi } from 'vitest';
import { ContactInquiryTopic, ContactPortfolioSize } from '@eirady/shared';
import type { PrismaService } from '@/database/prisma.service.js';
import type { MailService } from '@/modules/mail/mail.service.js';
import { ContactService } from './contact.service.js';

describe('ContactService', () => {
  const createMocks = () => {
    const prisma = {
      contactInquiry: {
        create: vi.fn(),
        update: vi.fn(),
      },
    } as unknown as PrismaService;

    const mailService = {
      sendContactOwnerNotification: vi.fn(),
      sendContactConfirmation: vi.fn(),
    } as unknown as MailService;

    const service = new ContactService(prisma, mailService);
    return { prisma, mailService, service };
  };

  it('persists a valid inquiry, sends dual emails, and marks ownerNotified=true', async () => {
    const { prisma, mailService, service } = createMocks();
    const createdAt = new Date('2026-12-20T19:00:00.000Z');

    (prisma.contactInquiry.create as Mock).mockImplementation(
      async ({ data }) => ({
        id: '11111111-1111-1111-1111-111111111111',
        ...data,
        ownerNotified: false,
        createdAt,
      }),
    );
    (prisma.contactInquiry.update as Mock).mockResolvedValue({});
    (
      mailService.sendContactOwnerNotification as Mock
    ).mockResolvedValue({
      messageId: 'mock-owner-1',
      recipient: 'owner@eirady.local',
    });
    (mailService.sendContactConfirmation as Mock).mockResolvedValue({
      messageId: 'mock-sender-1',
    });

    const result = await service.submitInquiry(
      {
        fullName: 'Karem El-Masry',
        email: 'karem@example.com',
        phone: '+201001234567',
        topic: ContactInquiryTopic.SALES_DEMO,
        portfolioSize: ContactPortfolioSize.UNITS_4_15,
        subject: 'Walkthrough for 12 apartments',
        message: 'We would like a quick demo of how FIFO rent splits work.',
        locale: 'en',
      },
      { ipAddress: '127.0.0.1', userAgent: 'Jest/1.0' },
    );

    expect(result.referenceCode).toMatch(/^IRD-\d{4}-[0-9A-F]{6}$/);
    expect(result.receivedAt).toBe(createdAt.toISOString());
    expect(prisma.contactInquiry.create).toHaveBeenCalledTimes(1);
    expect(mailService.sendContactOwnerNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceCode: result.referenceCode,
        email: 'karem@example.com',
        topic: ContactInquiryTopic.SALES_DEMO,
        portfolioSize: ContactPortfolioSize.UNITS_4_15,
      }),
    );
    expect(mailService.sendContactConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'karem@example.com',
        referenceCode: result.referenceCode,
        locale: 'en',
      }),
    );
    expect(prisma.contactInquiry.update).toHaveBeenCalledWith({
      where: { id: '11111111-1111-1111-1111-111111111111' },
      data: { ownerNotified: true },
    });
  });

  it('silently drops honeypot spam without DB writes or emails', async () => {
    const { prisma, mailService, service } = createMocks();

    const result = await service.submitInquiry({
      fullName: 'Spam Bot',
      email: 'bot@spam.test',
      topic: ContactInquiryTopic.GENERAL,
      subject: 'Buy links',
      message: 'Spam message content here.',
      website: 'https://spam.example.com',
    });

    expect(result.referenceCode).toMatch(/^IRD-\d{4}-[0-9A-F]{6}$/);
    expect(prisma.contactInquiry.create).not.toHaveBeenCalled();
    expect(mailService.sendContactOwnerNotification).not.toHaveBeenCalled();
    expect(mailService.sendContactConfirmation).not.toHaveBeenCalled();
  });

  it('still returns success if mail delivery fails after DB persistence', async () => {
    const { prisma, mailService, service } = createMocks();
    const createdAt = new Date('2026-12-20T19:05:00.000Z');

    (prisma.contactInquiry.create as Mock).mockImplementation(
      async ({ data }) => ({
        id: '22222222-2222-2222-2222-222222222222',
        ...data,
        ownerNotified: false,
        createdAt,
      }),
    );
    (
      mailService.sendContactOwnerNotification as Mock
    ).mockRejectedValue(new Error('SMTP timeout'));
    (mailService.sendContactConfirmation as Mock).mockRejectedValue(
      new Error('SMTP timeout'),
    );

    const result = await service.submitInquiry({
      fullName: 'Nadia Youssef',
      email: 'nadia@example.com',
      topic: ContactInquiryTopic.TECHNICAL_SUPPORT,
      subject: 'Export question',
      message: 'How do I download the monthly cash flow CSV report?',
      locale: 'ar',
    });

    expect(result.referenceCode).toMatch(/^IRD-\d{4}-[0-9A-F]{6}$/);
    expect(prisma.contactInquiry.create).toHaveBeenCalledTimes(1);
    expect(prisma.contactInquiry.update).not.toHaveBeenCalled();
  });
});
