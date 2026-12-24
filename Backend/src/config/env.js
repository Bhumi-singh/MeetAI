
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({

    PORT: z.coerce.number().int().min(1).max(65535)
        .default(8000),

    NODE_ENV: z.enum([
        "development",
        "production",
        "test"
    ]).default("development"),

    MONGO_URL: z.string().regex(
        /^mongodb(\+srv)?:\/\//
    ),

    MONGO_DB_NAME: z.string().min(1),

    CLIENT_URL: z.string().url(),

    JWT_ACCESS_SECRET: z.string().min(64),

    JWT_REFRESH_SECRET: z.string().min(64),

    JWT_ACCESS_EXPIRES_IN: z.literal("15m"),

    JWT_REFRESH_EXPIRES_IN: z.literal("7d"),

    BCRYPT_SALT_ROUNDS: z.coerce.number()
        .int().min(10).max(15).default(12)

}).refine(
    (data) =>
        data.JWT_ACCESS_SECRET !== data.JWT_REFRESH_SECRET,
    {
        message: "JWT secrets must be different",
        path: ["JWT_REFRESH_SECRET"]
    }
);

const result = envSchema.safeParse(process.env);

if (!result.success) {

    console.error("Invalid environment configuration:");

    for (const issue of result.error.issues) {
        console.error(
            `${issue.path.join(".")}: ${issue.message}`
        );
    }

    process.exit(1);
}

export const env = Object.freeze(result.data);
