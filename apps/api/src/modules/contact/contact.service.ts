import { Injectable, Logger } from '@nestjs/common';
import {
  DEFAULT_LOCALE,
  type CreateContactInquiryResponseDto,
  type SupportedLocale,
} from '@eirady/shared';
import { randomBytes } from 'crypto';
import { PrismaService } from '@/database/prisma.service.js';
import { MailService } from '@/modules/mail/mail.service.js';
import type { CreateContactInquiryDto } from './dto/create-contact-inquiry.dto.js';

export interface ContactSubmissionMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  private generateReferenceCode(): string {
    const year = new Date().getUTCFullYear();
    const token = randomBytes(3).toString('hex').toUpperCase();
    return `IRD-${year}-${token}`;
  }

  async submitInquiry(
    dto: CreateContactInquiryDto,
    meta: ContactSubmissionMeta = {},
  ): Promise<CreateContactInquiryResponseDto> {
    const receivedAt = new Date();
    const referenceCode = this.generateReferenceCode();

    // Silent honeypot discard: bots receive 201 without storing spam or sending email
    if (dto.website && dto.website.trim().length > 0) {
      this.logger.warn(
        `Honeypot triggered on contact submission from ip=${meta.ipAddress ?? 'unknown'}`,
      );
      return {
        referenceCode,
        receivedAt: receivedAt.toISOString(),
      };
    }

    const locale: SupportedLocale = dto.locale ?? DEFAULT_LOCALE;
    const truncatedIp = meta.ipAddress?.slice(0, 64) ?? null;
    const truncatedUa = meta.userAgent?.slice(0, 255) ?? null;

    const record = await this.prisma.contactInquiry.create({
      data: {
        referenceCode,
        fullName: dto.fullName,
        email: dto.email,
        phone: dto.phone ?? null,
        topic: dto.topic,
        portfolioSize: dto.portfolioSize ?? null,
        subject: dto.subject,
        message: dto.message,
        locale,
        ipAddress: truncatedIp,
        userAgent: truncatedUa,
      },
    });

    const [ownerResult, confirmationResult] = await Promise.allSettled([
      this.mailService.sendContactOwnerNotification({
        referenceCode: record.referenceCode,
        fullName: record.fullName,
        email: record.email,
        phone: record.phone,
        topic: dto.topic,
        portfolioSize: dto.portfolioSize ?? null,
        subject: record.subject,
        message: record.message,
        locale,
      }),
      this.mailService.sendContactConfirmation({
        to: record.email,
        referenceCode: record.referenceCode,
        fullName: record.fullName,
        topic: dto.topic,
        subject: record.subject,
        locale,
      }),
    ]);

    if (ownerResult.status === 'fulfilled') {
      await this.prisma.contactInquiry
        .update({
          where: { id: record.id },
          data: { ownerNotified: true },
        })
        .catch((err) => {
          this.logger.warn(
            `Failed to mark ownerNotified for ${record.referenceCode}: ${err instanceof Error ? err.message : String(err)}`,
          );
        });
    } else {
      this.logger.error(
        `Failed to send contact owner notification for ${record.referenceCode}: ${
          ownerResult.reason instanceof Error
            ? ownerResult.reason.message
            : String(ownerResult.reason)
        }`,
      );
    }

    if (confirmationResult.status === 'rejected') {
      this.logger.warn(
        `Failed to send contact confirmation email to ${record.email} (${record.referenceCode}): ${
          confirmationResult.reason instanceof Error
            ? confirmationResult.reason.message
            : String(confirmationResult.reason)
        }`,
      );
    }

    return {
      referenceCode: record.referenceCode,
      receivedAt: record.createdAt.toISOString(),
    };
  }
}
