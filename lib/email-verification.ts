import crypto from "node:crypto";
import { buildVerificationEmail } from "@/lib/email-templates";
import { mailConfigured, sendEmail } from "@/lib/mail";

const TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

function sign(payload: string): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  return crypto.createHmac("sha256", secret).update(`verify-email:${payload}`).digest("base64url");
}

export function createVerificationToken(userId: string, email: string, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, email, expires: now + TOKEN_LIFETIME_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readVerificationToken(
  token: string,
  now = Date.now(),
): { userId: string; email: string } | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.userId !== "string" || typeof data.email !== "string") return null;
    return data.expires > now ? { userId: data.userId, email: data.email } : null;
  } catch {
    return null;
  }
}

/**
 * The link's host comes from configuration, never from the request, so a forged
 * Host header cannot send someone's confirmation token elsewhere.
 */
export function getAppOrigin(): string | null {
  const configured = process.env.APP_BASE_URL?.trim() || process.env.AUTH_URL?.trim();
  if (configured) return new URL(configured).origin;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return process.env.NODE_ENV === "development" ? "http://localhost:3000" : null;
}

export async function sendVerificationEmail(userId: string, email: string): Promise<boolean> {
  const origin = getAppOrigin();
  if (!origin || !mailConfigured()) return false;
  const link = `${origin}/verify-email?token=${createVerificationToken(userId, email)}`;
  const template = buildVerificationEmail({ verifyUrl: link });
  return sendEmail(email, template.subject, template.text, template.html);
}
