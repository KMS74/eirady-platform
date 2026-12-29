import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import nodemailer from 'nodemailer';

// Load apps/api/.env if present (Node 22 built-in loader)
const localEnvPath = resolve(process.cwd(), '.env');
if (existsSync(localEnvPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(localEnvPath);
}

const provider = process.env.MAIL_PROVIDER ?? 'mock';
const host = (process.env.SMTP_HOST ?? '').trim();
const port = Number(process.env.SMTP_PORT ?? '465');
const secure = process.env.SMTP_SECURE === 'true';
const user = (process.env.SMTP_USER ?? '').trim();
const pass = process.env.SMTP_PASS ?? '';
const from = (process.env.MAIL_FROM ?? 'Eirady <noreply@eirady.local>').trim();
const contactRecipient = (process.env.CONTACT_RECIPIENT_EMAIL ?? '').trim();
const fromEmail = (/^.*<([^>]+)>$/.exec(from)?.[1] ?? from).trim();
const effectiveNotificationInbox = contactRecipient || fromEmail;
const recipientArg = process.argv.slice(2).find((arg) => arg.includes('@'));

if (provider !== 'smtp') {
  console.error(
    `MAIL_PROVIDER is "${provider}". Set MAIL_PROVIDER=smtp in apps/api/.env first.`,
  );
  process.exit(1);
}

if (!host) {
  console.error('SMTP_HOST is empty in apps/api/.env.');
  process.exit(1);
}

const isLocalHost =
  host === 'localhost' || host === '127.0.0.1' || host === 'mailpit';

const transporter = nodemailer.createTransport({
  host,
  port,
  secure,
  ...(!secure && !isLocalHost && port === 587 ? { requireTLS: true } : {}),
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
  ...(user && pass ? { auth: { user, pass } } : {}),
});

try {
  await transporter.verify();
  console.log(`SMTP connection and authentication verified (${host}:${port}).`);
  console.log(`Active MAIL_FROM: ${from}`);
  console.log(`Notification inbox (CONTACT_RECIPIENT_EMAIL / fallback): ${effectiveNotificationInbox}`);

  const target = recipientArg || effectiveNotificationInbox || (user.includes('@') ? user : '');
  if (target) {
    const info = await transporter.sendMail({
      from,
      to: target,
      subject: 'Eirady SMTP Test — Email Delivery Ready',
      text: 'Your Eirady SMTP configuration is working and ready to send account verification and notification emails.',
    });
    console.log(`Test email sent to ${target} (messageId=${info.messageId}).`);
  } else {
    console.log(
      'Tip: pass a recipient address to send a real test message: pnpm --filter @eirady/api mail:test -- you@example.com',
    );
  }
} catch (error) {
  console.error(
    `SMTP verification failed (${host}:${port}):`,
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
} finally {
  transporter.close();
}
