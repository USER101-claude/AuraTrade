import 'dotenv/config'
import { z } from 'zod'

const emptyToUndefined = (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val)

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().url(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  EMAIL_PROVIDER: z.preprocess(emptyToUndefined, z.enum(['resend', 'brevo']).optional()),
  EMAIL_FROM: z.preprocess(emptyToUndefined, z.string().email().optional()),
  RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  BREVO_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMS_PROVIDER: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMS_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const env = parsed.data
