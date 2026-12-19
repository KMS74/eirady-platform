import { validateEnv } from './env.config';

const BASE_PROD_ENV: Record<string, string> = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://user:pass@db.neon.tech/eirady?sslmode=require',
  JWT_ACCESS_SECRET: 'a'.repeat(40),
  JWT_REFRESH_SECRET: 'b'.repeat(40),
  CORS_ORIGIN: 'https://app.eirady.com',
  APP_PUBLIC_URL: 'https://app.eirady.com',
  API_PUBLIC_URL: 'https://api.eirady.com',
  COOKIE_DOMAIN: '.eirady.com',
  S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
  S3_REGION: 'auto',
  S3_ACCESS_KEY: 'r2_prod_access_key',
  S3_SECRET_KEY: 'r2_prod_secret_key',
  S3_BUCKET: 'eirady-prod-attachments',
  BILLING_PROVIDER: 'paymob',
  PAYMOB_SECRET_KEY: 'egy_sk_live_xxx',
  PAYMOB_PUBLIC_KEY: 'egy_pk_live_xxx',
  PAYMOB_HMAC_SECRET: 'hmac_live_xxx',
  PAYMOB_INTEGRATION_IDS: '123456,789012',
  MAIL_PROVIDER: 'smtp',
  MAIL_FROM: 'Eirady <no-reply@eirady.com>',
  SMTP_HOST: 'smtp-relay.brevo.com',
  SMTP_PORT: '587',
  SMTP_USER: 'brevo-user',
  SMTP_PASS: 'brevo-pass',
};

describe('validateEnv production fail-fast checks', () => {
  it('accepts a complete production configuration', () => {
    const parsed = validateEnv(BASE_PROD_ENV);
    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.COOKIE_DOMAIN).toBe('.eirady.com');
  });

  it('rejects mock billing, mock mail, localhost origins, default S3, and missing COOKIE_DOMAIN in production', () => {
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
      validateEnv({ ...BASE_PROD_ENV, S3_ACCESS_KEY: 'pms_minio_admin' }),
    ).toThrow(/S3_ENDPOINT/);

    const withoutCookieDomain = { ...BASE_PROD_ENV };
    delete withoutCookieDomain.COOKIE_DOMAIN;
    expect(() => validateEnv(withoutCookieDomain)).toThrow(/COOKIE_DOMAIN/);
  });
});
