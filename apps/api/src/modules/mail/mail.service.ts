import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ContactInquiryTopic,
  ContactPortfolioSize,
  PlanCode,
  SubscriptionStatus,
  TRIAL_DAYS,
  type SupportedLocale,
  type TrialExtensionFeatureKey,
  type TrialExtensionPurchaseIntent,
} from '@pms/shared';
import type { EnvConfig } from '../../config/env.config.js';
import { buildAccountDeletionEmail } from './templates/account-deletion.template.js';
import {
  buildBillingLifecycleEmail,
  type LifecycleEmailKind,
} from './templates/billing-lifecycle.template.js';
import {
  buildContactConfirmationEmail,
  buildContactOwnerNotificationEmail,
} from './templates/contact-inquiry.template.js';
import { buildPasswordChangedEmail } from './templates/password-changed.template.js';
import { buildPasswordResetEmail } from './templates/password-reset.template.js';
import {
  buildTrialExtensionDecisionEmail,
  buildTrialExtensionFounderEmail,
} from './templates/trial-extension.template.js';
import { buildVerificationEmail } from './templates/verification-email.template.js';
import { buildWelcomeEmail } from './templates/welcome-email.template.js';
import {
  MAIL_TRANSPORT_TOKEN,
  type MailTransport,
} from './transports/mail-transport.interface.js';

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
  trialDays?: number;
}

export interface SendPasswordResetEmailParams {
  to: string;
  fullName: string;
  locale: SupportedLocale;
  rawToken: string;
  expiresInSeconds: number;
}

export interface SendPasswordChangedEmailParams {
  to: string;
  fullName: string;
  locale: SupportedLocale;
  viaReset: boolean;
}

export interface SendBillingLifecycleEmailParams {
  to: string;
  fullName: string;
  locale: SupportedLocale;
  kind: LifecycleEmailKind;
  plan?: PlanCode;
  invoiceId?: string;
  invoiceNumber?: string;
  amountEgp?: string;
  periodEndDate?: string;
  graceDays?: number;
}

export interface SendAccountDeletionEmailParams {
  to: string;
  fullName: string;
  locale: SupportedLocale;
  scheduledForDate?: string;
  canceled: boolean;
}

export interface SendContactOwnerNotificationParams {
  referenceCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  topic: ContactInquiryTopic;
  portfolioSize?: ContactPortfolioSize | null;
  subject: string;
  message: string;
  locale: SupportedLocale;
}

export interface SendTrialExtensionFounderNotificationParams {
  referenceCode: string;
  landlordName: string;
  landlordEmail: string;
  contactPhone?: string | null;
  activeProperties: number;
  activeUnits: number;
  currentPlan: PlanCode;
  currentStatus: SubscriptionStatus;
  currentTrialEndsAt?: string | null;
  rating?: number | null;
  favoriteFeatures?: TrialExtensionFeatureKey[];
  improvementFeedback?: string | null;
  purchaseIntent?: TrialExtensionPurchaseIntent | null;
  note?: string | null;
  rawToken: string;
}

export interface SendTrialExtensionDecisionEmailParams {
  to: string;
  referenceCode: string;
  landlordName: string;
  locale: SupportedLocale;
  approved: boolean;
  grantedDays?: number | null;
  grantedTrialEndsAt?: string | null;
  decisionNote?: string | null;
}

export interface SendContactConfirmationParams {
  to: string;
  referenceCode: string;
  fullName: string;
  topic: ContactInquiryTopic;
  subject: string;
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

  buildLoginUrl(): string {
    return `${this.getAppPublicUrl()}/login`;
  }

  buildPasswordResetUrl(rawToken: string): string {
    return `${this.getAppPublicUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
  }

  buildBillingSettingsUrl(): string {
    return `${this.getAppPublicUrl()}/settings?tab=billing`;
  }

  buildInvoiceUrl(invoiceId: string): string {
    return `${this.getAppPublicUrl()}/billing/invoices/${encodeURIComponent(invoiceId)}`;
  }

  buildPrivacySettingsUrl(): string {
    return `${this.getAppPublicUrl()}/settings?tab=privacy`;
  }

  buildContactUrl(): string {
    return `${this.getAppPublicUrl()}/contact`;
  }

  buildFaqUrl(): string {
    return `${this.getAppPublicUrl()}/faq`;
  }

  resolveContactRecipientEmail(): string {
    const explicit = this.configService
      .get('CONTACT_RECIPIENT_EMAIL', { infer: true })
      ?.trim();
    if (explicit) {
      return explicit;
    }

    const fromRaw = this.configService
      .get('MAIL_FROM', { infer: true })
      .trim();
    const angleMatch = /<([^>]+)>/.exec(fromRaw);
    return (angleMatch?.[1] ?? fromRaw).trim();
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
      replyTo: this.resolveContactRecipientEmail(),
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
    const trialDays =
      params.trialDays ??
      this.configService.get('TRIAL_DAYS_OVERRIDE', { infer: true }) ??
      TRIAL_DAYS;
    const rendered = buildWelcomeEmail({
      fullName: params.fullName,
      dashboardUrl,
      locale: params.locale,
      trialDays,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
      dashboardUrl,
    };
  }

  async sendPasswordResetEmail(
    params: SendPasswordResetEmailParams,
  ): Promise<{ messageId: string; resetUrl: string }> {
    const resetUrl = this.buildPasswordResetUrl(params.rawToken);
    const expiresInMinutes = Math.max(
      1,
      Math.round(params.expiresInSeconds / 60),
    );
    const rendered = buildPasswordResetEmail({
      fullName: params.fullName,
      resetUrl,
      locale: params.locale,
      expiresInMinutes,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
      resetUrl,
    };
  }

  async sendPasswordChangedEmail(
    params: SendPasswordChangedEmailParams,
  ): Promise<{ messageId: string }> {
    const loginUrl = this.buildLoginUrl();
    const rendered = buildPasswordChangedEmail({
      fullName: params.fullName,
      loginUrl,
      locale: params.locale,
      viaReset: params.viaReset,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
    };
  }

  async sendBillingLifecycleEmail(
    params: SendBillingLifecycleEmailParams,
  ): Promise<{ messageId: string }> {
    const billingUrl = this.buildBillingSettingsUrl();
    const invoiceUrl = params.invoiceId
      ? this.buildInvoiceUrl(params.invoiceId)
      : undefined;
    const rendered = buildBillingLifecycleEmail({
      kind: params.kind,
      fullName: params.fullName,
      locale: params.locale,
      billingUrl,
      invoiceUrl,
      plan: params.plan,
      invoiceNumber: params.invoiceNumber,
      amountEgp: params.amountEgp,
      periodEndDate: params.periodEndDate,
      graceDays: params.graceDays,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
    };
  }

  async sendAccountDeletionEmail(
    params: SendAccountDeletionEmailParams,
  ): Promise<{ messageId: string }> {
    const rendered = buildAccountDeletionEmail({
      fullName: params.fullName,
      locale: params.locale,
      privacySettingsUrl: this.buildPrivacySettingsUrl(),
      scheduledForDate: params.scheduledForDate,
      canceled: params.canceled,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
    };
  }

  async sendContactOwnerNotification(
    params: SendContactOwnerNotificationParams,
  ): Promise<{ messageId: string; recipient: string }> {
    const recipient = this.resolveContactRecipientEmail();
    const rendered = buildContactOwnerNotificationEmail({
      referenceCode: params.referenceCode,
      fullName: params.fullName,
      email: params.email,
      phone: params.phone,
      topic: params.topic,
      portfolioSize: params.portfolioSize,
      subject: params.subject,
      message: params.message,
      locale: params.locale,
      appUrl: this.getAppPublicUrl(),
    });

    const result = await this.transport.sendMail({
      to: recipient,
      replyTo: params.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
      recipient,
    };
  }

  async sendContactConfirmation(
    params: SendContactConfirmationParams,
  ): Promise<{ messageId: string }> {
    const rendered = buildContactConfirmationEmail({
      referenceCode: params.referenceCode,
      fullName: params.fullName,
      topic: params.topic,
      subject: params.subject,
      locale: params.locale,
      contactUrl: this.buildContactUrl(),
      faqUrl: this.buildFaqUrl(),
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
    };
  }

  async sendTrialExtensionFounderNotification(
    params: SendTrialExtensionFounderNotificationParams,
  ): Promise<{ messageId: string; recipient: string }> {
    const recipient = this.resolveContactRecipientEmail();
    const appUrl = this.getAppPublicUrl();
    const reviewUrl = `${appUrl}/billing/review-extension?token=${encodeURIComponent(params.rawToken)}`;
    const rendered = buildTrialExtensionFounderEmail({
      referenceCode: params.referenceCode,
      landlordName: params.landlordName,
      landlordEmail: params.landlordEmail,
      contactPhone: params.contactPhone,
      activeProperties: params.activeProperties,
      activeUnits: params.activeUnits,
      currentPlan: params.currentPlan,
      currentStatus: params.currentStatus,
      currentTrialEndsAt: params.currentTrialEndsAt,
      rating: params.rating,
      favoriteFeatures: params.favoriteFeatures,
      improvementFeedback: params.improvementFeedback,
      purchaseIntent: params.purchaseIntent,
      note: params.note,
      reviewUrl,
    });

    const result = await this.transport.sendMail({
      to: recipient,
      replyTo: params.landlordEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
      recipient,
    };
  }

  async sendTrialExtensionDecisionEmail(
    params: SendTrialExtensionDecisionEmailParams,
  ): Promise<{ messageId: string }> {
    const appUrl = this.getAppPublicUrl();
    const rendered = buildTrialExtensionDecisionEmail({
      referenceCode: params.referenceCode,
      landlordName: params.landlordName,
      locale: params.locale,
      approved: params.approved,
      grantedDays: params.grantedDays,
      grantedTrialEndsAt: params.grantedTrialEndsAt,
      decisionNote: params.decisionNote,
      dashboardUrl: `${appUrl}/dashboard`,
      billingUrl: `${appUrl}/settings?tab=billing`,
    });

    const result = await this.transport.sendMail({
      to: params.to,
      replyTo: this.resolveContactRecipientEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    return {
      messageId: result.messageId,
    };
  }
}
