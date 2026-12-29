import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    API_PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
    APP_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
    API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
    DATABASE_URL: z.string().url(),
    DIRECT_URL: z.string().url().optional(),
    TEST_DATABASE_URL: z.string().url().optional(),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().int().positive().default(6379),
    REDIS_URL: z.string().url().optional(),
    COOKIE_DOMAIN: z.string().optional(),
    CRON_SECRET: z.string().min(16).optional(),
    SENTRY_DSN: z.string().url().optional(),
    ENABLE_NOTIFICATIONS_WORKER: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v !== 'false'),
    S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
    S3_REGION: z.string().default('us-east-1'),
    S3_ACCESS_KEY: z.string().min(1).default('eirady_minio_admin'),
    S3_SECRET_KEY: z.string().min(1).default('eirady_minio_secret_key'),
    S3_BUCKET: z.string().min(1).default('eirady-attachments'),
    S3_FORCE_PATH_STYLE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
    BILLING_PROVIDER: z.enum(['mock', 'paymob']).default('mock'),
    BILLING_MODE: z.enum(['sandbox', 'live']).optional(),
    BILLING_SANDBOX_ALLOW_CHECKOUT: z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
    TRIAL_DAYS_OVERRIDE: z.coerce.number().int().min(1).max(365).optional(),
    CHECKOUT_SESSION_TTL_MINUTES: z.coerce
      .number()
      .int()
      .min(5)
      .max(1440)
      .default(30),
    PAYMOB_BASE_URL: z.string().url().default('https://accept.paymob.com'),
    PAYMOB_SECRET_KEY: z.string().optional(),
    PAYMOB_PUBLIC_KEY: z.string().optional(),
    PAYMOB_HMAC_SECRET: z.string().optional(),
    PAYMOB_INTEGRATION_IDS: z.string().optional(),
    MAIL_PROVIDER: z.enum(['mock', 'smtp']).default('mock'),
    MAIL_FROM: z.string().min(3).default('Eirady <noreply@eirady.local>'),
    CONTACT_RECIPIENT_EMAIL: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().email().optional(),
    ),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    EMAIL_VERIFICATION_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(86400),
    EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(60),
    PASSWORD_RESET_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(1800),
    PASSWORD_RESET_COOLDOWN_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(60),
  })
  .superRefine((data, ctx) => {
    if (data.MAIL_PROVIDER === 'smtp') {
      if (!data.SMTP_HOST || data.SMTP_HOST.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SMTP_HOST'],
          message: 'SMTP_HOST is required when MAIL_PROVIDER=smtp',
        });
      }
      if (!data.MAIL_FROM || data.MAIL_FROM.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MAIL_FROM'],
          message: 'MAIL_FROM is required when MAIL_PROVIDER=smtp',
        });
      }
      if (
        data.SMTP_USER &&
        data.SMTP_USER.trim().length > 0 &&
        (!data.SMTP_PASS || data.SMTP_PASS.trim().length === 0)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SMTP_PASS'],
          message: 'SMTP_PASS is required when SMTP_USER is configured',
        });
      }
    }

    if (data.BILLING_PROVIDER === 'paymob') {
      if (!data.PAYMOB_SECRET_KEY || data.PAYMOB_SECRET_KEY.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['PAYMOB_SECRET_KEY'],
          message: 'PAYMOB_SECRET_KEY is required when BILLING_PROVIDER=paymob',
        });
      }
      if (!data.PAYMOB_PUBLIC_KEY || data.PAYMOB_PUBLIC_KEY.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['PAYMOB_PUBLIC_KEY'],
          message: 'PAYMOB_PUBLIC_KEY is required when BILLING_PROVIDER=paymob',
        });
      }
      if (
        !data.PAYMOB_HMAC_SECRET ||
        data.PAYMOB_HMAC_SECRET.trim().length === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['PAYMOB_HMAC_SECRET'],
          message: 'PAYMOB_HMAC_SECRET is required when BILLING_PROVIDER=paymob',
        });
      }
      const ids = (data.PAYMOB_INTEGRATION_IDS ?? '')
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0);
      if (ids.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['PAYMOB_INTEGRATION_IDS'],
          message:
            'PAYMOB_INTEGRATION_IDS must contain at least one numeric integration ID when BILLING_PROVIDER=paymob',
        });
      }
    }

    if (data.NODE_ENV === 'production') {
      if (data.BILLING_PROVIDER === 'mock') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['BILLING_PROVIDER'],
          message: 'BILLING_PROVIDER cannot be "mock" in production',
        });
      }
      if (data.MAIL_PROVIDER === 'mock') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MAIL_PROVIDER'],
          message: 'MAIL_PROVIDER cannot be "mock" in production',
        });
      }
      if (
        data.S3_ENDPOINT.includes('localhost') ||
        data.S3_ACCESS_KEY === 'eirady_minio_admin' ||
        data.S3_SECRET_KEY === 'eirady_minio_secret_key' ||
        data.S3_ACCESS_KEY === 'pms_minio_admin' ||
        data.S3_SECRET_KEY === 'pms_minio_secret_key'
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['S3_ENDPOINT'],
          message:
            'Production S3/R2 endpoint and credentials must be configured (local MinIO defaults are forbidden)',
        });
      }
      if (
        data.APP_PUBLIC_URL.includes('localhost') ||
        data.CORS_ORIGIN.includes('localhost')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['APP_PUBLIC_URL'],
          message:
            'APP_PUBLIC_URL and CORS_ORIGIN must not point to localhost in production',
        });
      }
      if (!data.DIRECT_URL || data.DIRECT_URL.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DIRECT_URL'],
          message:
            'DIRECT_URL is required in production (Neon non-pooled connection URL for Prisma migrations)',
        });
      }
      if (data.COOKIE_DOMAIN && data.COOKIE_DOMAIN.trim().length > 0) {
        const normalizedDomain = data.COOKIE_DOMAIN.trim()
          .toLowerCase()
          .replace(/^\./, '');
        if (
          normalizedDomain === 'vercel.app' ||
          normalizedDomain.endsWith('.vercel.app') ||
          normalizedDomain === 'onrender.com' ||
          normalizedDomain.endsWith('.onrender.com')
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['COOKIE_DOMAIN'],
            message:
              'COOKIE_DOMAIN cannot be set on public suffixes (vercel.app / onrender.com); omit it for host-only cookies behind the Vercel proxy',
          });
        }
      }
    }
  });

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return parsed.data;
}
