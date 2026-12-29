import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.config.js';
import { EmailDispatchService } from './email-dispatch.service.js';
import { MailService } from './mail.service.js';
import { MAIL_TRANSPORT_TOKEN } from './transports/mail-transport.interface.js';
import { MockMailTransport } from './transports/mock-mail.transport.js';
import { SmtpMailTransport } from './transports/smtp-mail.transport.js';

@Global()
@Module({
  providers: [
    MailService,
    EmailDispatchService,
    MockMailTransport,
    SmtpMailTransport,
    {
      provide: MAIL_TRANSPORT_TOKEN,
      inject: [ConfigService, MockMailTransport, SmtpMailTransport],
      useFactory: (
        configService: ConfigService<EnvConfig, true>,
        mockTransport: MockMailTransport,
        smtpTransport: SmtpMailTransport,
      ) => {
        const provider = configService.get('MAIL_PROVIDER', { infer: true });
        return provider === 'smtp' ? smtpTransport : mockTransport;
      },
    },
  ],
  exports: [MailService, EmailDispatchService, MockMailTransport],
})
export class MailModule {}
