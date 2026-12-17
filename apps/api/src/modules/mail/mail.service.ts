import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SupportedLocale } from '@pms/shared';
import type { EnvConfig } from '../../config/env.config';
import { buildVerificationEmail } from './templates/verification-email.template';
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

@Injectable()
export class MailService {
  constructor(
    @Inject(MAIL_TRANSPORT_TOKEN)
    private readonly transport: MailTransport,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  buildVerificationUrl(rawToken: string): string {
    const appPublicUrl = this.configService
      .get('APP_PUBLIC_URL', { infer: true })
      .replace(/\/+$/, '');
    return `${appPublicUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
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
}
