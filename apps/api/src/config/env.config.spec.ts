import { validateEnv } from './env.config.js';

const BASE_PROD_ENV: Record<string, string> = {
  NODE_ENV: 'production',
  DATABASE_URL:
    'postgresql://user:pass@ep-demo-pooler.eu-central-1.aws.neon.tech/eirady?sslmode=require',
  DIRECT_URL:
    'postgresql://user:pass@ep-demo.eu-central-1.aws.neon.tech/eirady?sslmode=require',
  TRUST_PROXY_HOPS: '2',
  JWT_ACCESS_SECRET: 'a'.repeat(40),
  JWT_REFRESH_SECRET: 'b'.repeat(40),
  CORS_ORIGIN: 'https://eirady.vercel.app',
  APP_PUBLIC_URL: 'https://eirady.vercel.app',
  API_PUBLIC_URL: 'https://eirady-api.onrender.com',
  S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
  S3_REGION: 'auto',
  S3_ACCESS_KEY: 'r2_prod_access_key',
  S3_SECRET_KEY: 'r2_prod_secret_key',
  S3_BUCKET: 'eirady-attachments',
  BILLING_PROVIDER: 'paymob',
  PAYMOB_SECRET_KEY: 'egy_sk_live_xxx',
  PAYMOB_PUBLIC_KEY: 'egy_pk_live_xxx',
  PAYMOB_HMAC_SECRET: 'hmac_live_xxx',
  PAYMOB_INTEGRATION_IDS: '123456,789012',
  MAIL_PROVIDER: 'smtp',
  MAIL_FROM: 'Eirady <sender@gmail.com>',
  SMTP_HOST: 'smtp-relay.brevo.com',
  SMTP_PORT: '587',
  SMTP_USER: 'brevo-user',
  SMTP_PASS: 'brevo-pass',
};

describe('validateEnv production fail-fast checks', () => {
  it('accepts a complete production configuration without COOKIE_DOMAIN (host-only cookies via proxy)', () => {
    const parsed = validateEnv(BASE_PROD_ENV);
    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.COOKIE_DOMAIN).toBeUndefined();
    expect(parsed.TRUST_PROXY_HOPS).toBe(2);
    expect(parsed.DIRECT_URL).toBe(BASE_PROD_ENV.DIRECT_URL);
  });

  it('defaults TRUST_PROXY_HOPS to 0 when omitted and coerces string numbers', () => {
    const withoutHops = { ...BASE_PROD_ENV };
    delete withoutHops.TRUST_PROXY_HOPS;
    expect(validateEnv(withoutHops).TRUST_PROXY_HOPS).toBe(0);
    expect(validateEnv({ ...BASE_PROD_ENV, TRUST_PROXY_HOPS: '1' }).TRUST_PROXY_HOPS).toBe(1);
  });

  it('accepts a custom COOKIE_DOMAIN when owning a custom domain', () => {
    const parsed = validateEnv({
      ...BASE_PROD_ENV,
      COOKIE_DOMAIN: '.eirady.com',
    });
    expect(parsed.COOKIE_DOMAIN).toBe('.eirady.com');
  });

  it('validates optional CRON_SECRET minimum length', () => {
    expect(
      validateEnv({
        ...BASE_PROD_ENV,
        CRON_SECRET: '0123456789abcdef0123456789abcdef',
      }).CRON_SECRET,
    ).toBe('0123456789abcdef0123456789abcdef');

    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, CRON_SECRET: 'too-short' }),
    ).toThrow(/CRON_SECRET/);
  });

  it('rejects mock billing, mock mail, localhost origins, default S3, missing DIRECT_URL, and public-suffix COOKIE_DOMAIN in production', () => {
    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, BILLING_PROVIDER: 'mock' }),
    ).toThrow(/BILLING_PROVIDER/);

    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, MAIL_PROVIDER: 'mock' }),
    ).toThrow(/MAIL_PROVIDER/);

    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, APP_PUBLIC_URL: 'http://localhost:3000' }),
    ).toThrow(/APP_PUBLIC_URL/);

    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, S3_ACCESS_KEY: 'eirady_minio_admin' }),
    ).toThrow(/S3_ENDPOINT/);

    const withoutDirectUrl = { ...BASE_PROD_ENV };
    delete withoutDirectUrl.DIRECT_URL;
    expect(() => validateEnv(withoutDirectUrl)).toThrow(/DIRECT_URL/);

    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, COOKIE_DOMAIN: '.vercel.app' }),
    ).toThrow(/COOKIE_DOMAIN/);

    expect(() =>
      validateEnv({ ...BASE_PROD_ENV, COOKIE_DOMAIN: 'eirady.onrender.com' }),
    ).toThrow(/COOKIE_DOMAIN/);
  });

  it('validates CONTACT_RECIPIENT_EMAIL and treats blank strings as undefined', () => {
    expect(
      validateEnv({
        ...BASE_PROD_ENV,
        CONTACT_RECIPIENT_EMAIL: 'eirady.app@gmail.com',
      }).CONTACT_RECIPIENT_EMAIL,
    ).toBe('eirady.app@gmail.com');

    expect(
      validateEnv({
        ...BASE_PROD_ENV,
        CONTACT_RECIPIENT_EMAIL: '',
      }).CONTACT_RECIPIENT_EMAIL,
    ).toBeUndefined();

    expect(
      validateEnv({
        ...BASE_PROD_ENV,
        CONTACT_RECIPIENT_EMAIL: '   ',
      }).CONTACT_RECIPIENT_EMAIL,
    ).toBeUndefined();

    expect(() =>
      validateEnv({
        ...BASE_PROD_ENV,
        CONTACT_RECIPIENT_EMAIL: 'not-an-email',
      }),
    ).toThrow(/CONTACT_RECIPIENT_EMAIL/);
  });
});
