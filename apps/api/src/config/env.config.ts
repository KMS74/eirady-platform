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
    TEST_DATABASE_URL: z.string().url().optional(),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().int().positive().default(6379),
    ENABLE_NOTIFICATIONS_WORKER: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v !== 'false'),
    S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
    S3_REGION: z.string().default('us-east-1'),
    S3_ACCESS_KEY: z.string().min(1).default('pms_minio_admin'),
    S3_SECRET_KEY: z.string().min(1).default('pms_minio_secret_key'),
    S3_BUCKET: z.string().min(1).default('pms-attachments'),
    S3_FORCE_PATH_STYLE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
    BILLING_PROVIDER: z.enum(['mock', 'paymob']).default('mock'),
    PAYMOB_BASE_URL: z.string().url().default('https://accept.paymob.com'),
    PAYMOB_SECRET_KEY: z.string().optional(),
    PAYMOB_PUBLIC_KEY: z.string().optional(),
    PAYMOB_HMAC_SECRET: z.string().optional(),
    PAYMOB_INTEGRATION_IDS: z.string().optional(),
  })
  .superRefine((data, ctx) => {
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
