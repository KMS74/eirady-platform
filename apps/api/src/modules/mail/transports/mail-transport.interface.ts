export const MAIL_TRANSPORT_TOKEN = Symbol('MAIL_TRANSPORT_TOKEN');

export interface SendMailInput {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendMailResult {
  messageId: string;
}

export interface MailTransport {
  readonly name: 'mock' | 'smtp';
  sendMail(input: SendMailInput): Promise<SendMailResult>;
}
