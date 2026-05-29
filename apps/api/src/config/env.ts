import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(8),
  JWT_EXPIRES_IN: z.string().default("8h"),
  BILLING_PROVIDER: z.string().default("lemon_squeezy"),
  LEMON_SQUEEZY_WEBHOOK_SECRET: z.string().optional(),
  PADDLE_WEBHOOK_SECRET: z.string().optional()
});

export const env = envSchema.parse(process.env);

