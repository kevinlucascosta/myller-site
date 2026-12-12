import { z } from 'zod';

const emptyToUndefined = (value: unknown) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  CORS_ORIGIN: z
    .string()
    .optional()
    .default('http://127.0.0.1:4173,http://localhost:4173'),
  // Prepared for external PostgreSQL (provider defined later). Not required for /health.
  DATABASE_URL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  // Optional at boot/health; required for admin auth operations.
  ADMIN_SESSION_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().min(32, 'ADMIN_SESSION_SECRET must be at least 32 characters').optional(),
  ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment variables: ${issues}`);
}

const raw = parsed.data;

const corsOrigins = raw.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  ...raw,
  corsOrigins,
  isProduction: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
};

export function getAdminSessionSecret(): string {
  const fromEnv = env.ADMIN_SESSION_SECRET;
  const fromProcess = typeof process.env.ADMIN_SESSION_SECRET === 'string' ? process.env.ADMIN_SESSION_SECRET.trim() : '';
  const secret = fromEnv || (fromProcess.length > 0 ? fromProcess : undefined);
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET is required for admin authentication operations.');
  }
  // Require >= 32 chars; operationally generate with CSPRNG (32+ bytes, e.g. openssl rand -base64 48).
  if (secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be at least 32 characters.');
  }
  const blocked = new Set(['', 'changeme', 'change-me', 'default', 'password', 'secret', 'admin', '123456']);
  if (blocked.has(secret.trim().toLowerCase())) {
    throw new Error('ADMIN_SESSION_SECRET is too weak.');
  }
  return secret;
}

export type Env = typeof env;
