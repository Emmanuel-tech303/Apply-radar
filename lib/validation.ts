import { z } from "zod";

export const UuidSchema = z.string().uuid("Invalid record identifier.");

export const SafeHttpUrlSchema = z
  .string()
  .trim()
  .max(2_000)
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Enter a complete link beginning with http:// or https://." },
  );

export const InboundEmailSchema = z.object({
  recipientAlias: z.string().email().max(254),
  sender: z.string().email().max(254),
  subject: z.string().max(998).optional().default(""),
  body: z.string().max(100_000).optional().default(""),
});

export const ForwardingVerificationSchema = z
  .object({
    recipientAlias: z.string().email().max(254),
    sender: z.string().email().max(254).optional(),
    verificationCode: z.string().regex(/^\d{9}$/).optional(),
    verificationLink: z.string().url().max(4_000).optional(),
  })
  .refine((payload) => payload.verificationCode || payload.verificationLink, {
    message: "A verification code or link is required.",
  });

export const QuickApplicationSchema = z.object({
  companyName: z.string().trim().min(1).max(100),
  jobRole: z.string().trim().min(1).max(120),
  notes: z.string().trim().max(1_500).optional(),
});

export const PatchApplicationSchema = z.object({
  company_name: z.string().trim().min(1).max(100).optional(),
  job_role: z.string().trim().min(1).max(120).optional(),
  status: z.enum(["applied", "interview", "offer", "rejected"]).optional(),
  job_url: SafeHttpUrlSchema.nullable().optional(),
  user_notes: z.string().trim().max(1_500).nullable().optional(),
  prep_resources: z.array(z.unknown()).max(40).optional(),
});

export const SignInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const SignUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(100, "Keep your name under 100 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters for your password.")
    .max(128, "Password must be 128 characters or fewer."),
});
