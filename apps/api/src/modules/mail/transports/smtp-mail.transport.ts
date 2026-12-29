import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import type { EnvConfig } from '../../../config/env.config.js';
import type {
  MailTransport,
  SendMailInput,
  SendMailResult,
} from './mail-transport.interface.js';

@Injectable()
export class SmtpMailTransport
  implements MailTransport, OnModuleInit, OnModuleDestroy
{
  public readonly name = 'smtp' as const;
  private readonly logger = new Logger(SmtpMailTransport.name);
  private transporter: Transporter | null = null;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  onModuleInit(): void {
    const provider = this.configService.get('MAIL_PROVIDER', { infer: true });
    if (provider !== 'smtp') {
      return;
    }

    const host = this.configService.get('SMTP_HOST', { infer: true })?.trim();
    const port = this.configService.get('SMTP_PORT', { infer: true });
    const user = this.configService.get('SMTP_USER', { infer: true })?.trim();
    const pass = this.configService.get('SMTP_PASS', { infer: true })?.trim();
    const isLocalHost =
      host === 'localhost' || host === '127.0.0.1' || host === 'mailpit';

    if (!isLocalHost && (!user || !pass)) {
      this.logger.warn(
        `SMTP transport is configured for external host "${host}:${port}", but SMTP_USER or SMTP_PASS is empty. Set real SMTP credentials in apps/api/.env to send verification emails.`,
      );
      return;
    }

    const fromRaw = this.configService.get('MAIL_FROM', { infer: true }).trim();
    const angleMatch = /<([^>]+)>/.exec(fromRaw);
    const fromEmail = (angleMatch?.[1] ?? fromRaw).trim().toLowerCase();
    if (
      host?.toLowerCase() === 'smtp.gmail.com' &&
      user &&
      fromEmail &&
      user.toLowerCase() !== fromEmail
    ) {
      this.logger.warn(
        `Gmail SMTP detected with mismatched MAIL_FROM (${fromEmail}) and SMTP_USER (${user}). Gmail rewrites the sender address to SMTP_USER — align both to avoid sender mismatches.`,
      );
    }

    this.logger.log(`SMTP mail transport ready (${host}:${port})`);
  }

  private getOrCreateTransporter(): Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    const host = this.configService.get('SMTP_HOST', { infer: true });
    const port = this.configService.get('SMTP_PORT', { infer: true });
    const secure = this.configService.get('SMTP_SECURE', { infer: true });
    const user = this.configService.get('SMTP_USER', { infer: true })?.trim();
    const pass = this.configService.get('SMTP_PASS', { infer: true });
    const isLocalHost =
      host === 'localhost' || host === '127.0.0.1' || host === 'mailpit';

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      ...(!secure && !isLocalHost && port === 587 ? { requireTLS: true } : {}),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      ...(user && pass ? { auth: { user, pass } } : {}),
    });

    return this.transporter;
  }

  async sendMail(input: SendMailInput): Promise<SendMailResult> {
    const from = this.configService.get('MAIL_FROM', { infer: true });
    const transporter = this.getOrCreateTransporter();

    try {
      const info = await transporter.sendMail({
        from,
        to: input.to,
        ...(input.replyTo ? { replyTo: input.replyTo } : {}),
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      const messageId =
        typeof info.messageId === 'string' && info.messageId.length > 0
          ? info.messageId
          : `smtp-${Date.now()}`;

      this.logger.log(`Sent email via SMTP to=${input.to} id=${messageId}`);
      return { messageId };
    } catch (error) {
      this.logger.error(
        `SMTP delivery failed for ${input.to}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw error;
    }
  }

  onModuleDestroy(): void {
    if (this.transporter) {
      this.transporter.close();
      this.transporter = null;
    }
  }
}
