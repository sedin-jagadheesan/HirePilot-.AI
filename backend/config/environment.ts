import { config as loadEnv } from "dotenv";
import { z } from "zod";

loadEnv({ path: "../.env" });
loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("8h"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(16).default(12),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_EVALUATION_MODEL: z.string().default("gpt-4.1"),
  OPENAI_QUESTION_MODEL: z.string().default("gpt-4.1-mini"),
  OPENAI_TRANSCRIPTION_MODEL: z.string().default("whisper-1"),
  EMAIL_PROVIDER: z.enum(["smtp", "sendgrid"]).default("smtp"),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SENDGRID_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().email(),
  PLATFORM_NAME: z.string().default("HirePilot AI"),
  PLATFORM_BASE_URL: z.string().url(),
  INVITE_LINK_EXPIRY_HOURS: z.coerce.number().int().min(1).default(48),
  BULK_EMAIL_DELAY_MS: z.coerce.number().int().min(0).default(300),
  OTP_TTL_MINUTES: z.coerce.number().int().min(1).default(10),
  ALLOWED_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    )
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const env = parsed.data;

