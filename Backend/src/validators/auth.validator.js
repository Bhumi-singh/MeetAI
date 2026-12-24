
import { z } from "zod";

export const registerSchema = z.object({

    name: z.string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(50, "Name cannot exceed 50 characters"),

    username: z.string()
        .trim()
        .min(3, "Username must contain at least 3 characters")
        .max(30, "Username cannot exceed 30 characters")
        .regex(
            /^[a-zA-Z0-9_]+$/,
            "Username can only contain letters, numbers and underscores"
        ),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .refine(
            password => Buffer.byteLength(password, "utf8") <= 72,
            "Password cannot exceed 72 bytes"
        )

}).strict();

export const loginSchema = z.object({

    username: z.string()
        .trim()
        .min(1, "Username is required")
        .max(128, "Username is too long"),

    password: z.string()
        .min(1, "Password is required")
        .refine(
            password => Buffer.byteLength(password, "utf8") <= 72,
            "Password cannot exceed 72 bytes"
        )

}).strict();