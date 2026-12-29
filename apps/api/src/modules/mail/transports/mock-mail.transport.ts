import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { EnvConfig } from '../../../config/env.config.js';
import type {
  MailTransport,
  SendMailInput,
  SendMailResult,
} from './mail-transport.interface.js';

export interface SentMockMail {
  messageId: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  sentAt: Date;
}

@Injectable()
export class MockMailTransport implements MailTransport {
  public readonly name = 'mock' as const;
  private readonly logger = new Logger(MockMailTransport.name);
  private readonly outbox: SentMockMail[] = [];

  constructor(
    @Optional()
    private readonly configService?: ConfigService<EnvConfig, true>,
  ) {}

  async sendMail(input: SendMailInput): Promise<SendMailResult> {
    const messageId = `mock-${randomUUID()}@eirady.local`;
    const entry: SentMockMail = {
      messageId,
      to: input.to.trim().toLowerCase(),
      ...(input.replyTo ? { replyTo: input.replyTo.trim().toLowerCase() } : {}),
      subject: input.subject,
      html: input.html,
      text: input.text,
      sentAt: new Date(),
    };
    this.outbox.push(entry);

    const nodeEnv = this.configService?.get('NODE_ENV', { infer: true });
    if (nodeEnv !== 'test') {
      this.logger.log(
        `[MockMail] Captured email to=${entry.to} subject="${entry.subject}" messageId=${messageId}`,
      );
    }

    return { messageId };
  }

  getOutbox(): readonly SentMockMail[] {
    return this.outbox;
  }

  findLatestByRecipient(email: string): SentMockMail | undefined {
    const normalized = email.trim().toLowerCase();
    for (let i = this.outbox.length - 1; i >= 0; i -= 1) {
      if (this.outbox[i]?.to === normalized) {
        return this.outbox[i];
      }
    }
    return undefined;
  }

  clearOutbox(): void {
    this.outbox.length = 0;
  }
}
