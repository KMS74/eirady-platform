import { type Mocked, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import {
  ContactInquiryTopic,
  ContactPortfolioSize,
  PlanCode,
  SubscriptionStatus,
} from '@pms/shared';
import type { EnvConfig } from '../../config/env.config.js';
import { MailService } from './mail.service.js';
import type { MailTransport } from './transports/mail-transport.interface.js';

function createMailService(overrides: Partial<EnvConfig> = {}) {
  const values: Record<string, unknown> = {
    APP_PUBLIC_URL: 'https://eirady.vercel.app',
    MAIL_FROM: 'Eirady <eirady.app@gmail.com>',
    CONTACT_RECIPIENT_EMAIL: 'eirady.app@gmail.com',
    ...overrides,
  };

  const transport: Mocked<MailTransport> = {
    name: 'mock',
    sendMail: vi.fn().mockResolvedValue({ messageId: 'msg-123' }),
  };

  const configService = {
    get: vi.fn((key: string) => values[key]),
  } as unknown as ConfigService<EnvConfig, true>;

  const service = new MailService(transport, configService);
  return { service, transport };
}

describe('MailService notification recipient routing', () => {
  it('prefers CONTACT_RECIPIENT_EMAIL over MAIL_FROM when configured', () => {
    const { service } = createMailService({
      MAIL_FROM: 'Eirady <no-reply@eirady.com>',
      CONTACT_RECIPIENT_EMAIL: 'eirady.app@gmail.com',
    });

    expect(service.resolveContactRecipientEmail()).toBe('eirady.app@gmail.com');
  });

  it('falls back to the address inside MAIL_FROM when CONTACT_RECIPIENT_EMAIL is unset', () => {
    const { service } = createMailService({
      MAIL_FROM: 'Eirady <eirady.app@gmail.com>',
      CONTACT_RECIPIENT_EMAIL: undefined,
    });

    expect(service.resolveContactRecipientEmail()).toBe('eirady.app@gmail.com');
  });

  it('sends Contact Us owner notifications to the configured notification email with submitter replyTo', async () => {
    const { service, transport } = createMailService({
      MAIL_FROM: 'Eirady <eirady.app@gmail.com>',
      CONTACT_RECIPIENT_EMAIL: 'eirady.app@gmail.com',
    });

    const result = await service.sendContactOwnerNotification({
      referenceCode: 'IRD-2026-ABC123',
      fullName: 'Ahmed Mansour',
      email: 'ahmed@example.eg',
      phone: '+201001234567',
      topic: ContactInquiryTopic.GENERAL,
      portfolioSize: ContactPortfolioSize.UNITS_4_15,
      subject: 'Demo request',
      message: 'Would like to learn more.',
      locale: 'en',
    });

    expect(result).toEqual({
      messageId: 'msg-123',
      recipient: 'eirady.app@gmail.com',
    });
    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'eirady.app@gmail.com',
        replyTo: 'ahmed@example.eg',
      }),
    );
  });

  it('sends Contact Us confirmation receipt with replyTo pointing to the notification inbox', async () => {
    const { service, transport } = createMailService({
      MAIL_FROM: 'Eirady <no-reply@eirady.com>',
      CONTACT_RECIPIENT_EMAIL: 'eirady.app@gmail.com',
    });

    await service.sendContactConfirmation({
      to: 'ahmed@example.eg',
      referenceCode: 'IRD-2026-ABC123',
      fullName: 'Ahmed Mansour',
      topic: ContactInquiryTopic.GENERAL,
      subject: 'Demo request',
      locale: 'en',
    });

    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'ahmed@example.eg',
        replyTo: 'eirady.app@gmail.com',
      }),
    );
  });

  it('sends Trial Extension founder review notifications to the configured notification email with landlord replyTo', async () => {
    const { service, transport } = createMailService({
      MAIL_FROM: 'Eirady <eirady.app@gmail.com>',
      CONTACT_RECIPIENT_EMAIL: 'eirady.app@gmail.com',
    });

    const result = await service.sendTrialExtensionFounderNotification({
      referenceCode: 'EXT-2026-XYZ789',
      landlordName: 'Sara Elshafei',
      landlordEmail: 'sara@example.eg',
      contactPhone: '+201009998877',
      activeProperties: 2,
      activeUnits: 12,
      currentPlan: PlanCode.PRO,
      currentStatus: SubscriptionStatus.TRIALING,
      currentTrialEndsAt: '2026-12-30T00:00:00.000Z',
      rating: 5,
      rawToken: 'signed-review-token',
    });

    expect(result).toEqual({
      messageId: 'msg-123',
      recipient: 'eirady.app@gmail.com',
    });
    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'eirady.app@gmail.com',
        replyTo: 'sara@example.eg',
      }),
    );
  });
});
