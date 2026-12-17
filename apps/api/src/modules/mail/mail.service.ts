import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TRIAL_DAYS, type SupportedLocale } from '@pms/shared';
import type { EnvConfig } from '../../config/env.config';
import { buildVerificationEmail } from './templates/verification-email.template';
import { buildWelcomeEmail } from './templates/welcome-email.template';
import {
  MAIL_TRANSPORT_TOKEN,
  type MailTransport,
} from './transports/mail-transport.interface';

export interface SendEmailVerificationParams {
  to: string;
  fullName: string;
  locale: SupportedLocale;
  rawToken: string;
  expiresInSeconds: number;
}

export interface SendWelcomeEmailParams {
  to: string;
  fullName: string;
  locale: SupportedLocale;
}

@Injectable()
export class MailService {
  constructor(
    @Inject(MAIL_TRANSPORT_TOKEN)
    private readonly transport: MailTransport,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  private getAppPublicUrl(): string {
    return this.configService
      .get('APP_PUBLIC_URL', { infer: true })
      .replace(/\/+$/, '');
  }

  buildVerificationUrl(rawToken: string): string {
    return `${this.getAppPublicUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
  }

  buildDashboardUrl(): string {
    return `${this.getAppPublicUrl()}/dashboard`;
  }

  async sendEmailVerification(
    params: SendEmailVerificationParams,
  ): Promise<{ messageId: string; verificationUrl: string }> {
    const verificationUrl = this.buildVerificationUrl(params.rawToken);
    const expiresInHours = Math.max(1, Math.round(params.expiresInSeconds / 3600));
    const rendered = buildVerificationEmail({
      fullName: params.fullName,
      verificationUrl,
      locale: params.locale,
      expiresInHours,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
      verificationUrl,
    };
  }

  async sendWelcomeEmail(
    params: SendWelcomeEmailParams,
  ): Promise<{ messageId: string; dashboardUrl: string }> {
    const dashboardUrl = this.buildDashboardUrl();
    const rendered = buildWelcomeEmail({
      fullName: params.fullName,
      dashboardUrl,
      locale: params.locale,
      trialDays: TRIAL_DAYS,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
      dashboardUrl,
    };
  }
}
