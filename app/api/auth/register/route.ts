import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { sendVerificationEmail } from "@/lib/email-verification";
import { databaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { SignUpSchema } from "@/lib/validation";

function buildAssignedAlias(email: string, userId: string): string {
  const localPart =
    (email.split("@")[0] ?? "applicant").replace(/[^a-zA-Z0-9._-]/g, "") ||
    "applicant";
  const envDomain = process.env.NEXT_PUBLIC_EMAIL_ALIAS_DOMAIN?.trim().toLowerCase();
  const validDomain =
    envDomain &&
    /^[a-z0-9][a-z0-9.-]{1,251}[a-z0-9]$/.test(envDomain) &&
    !envDomain.includes("..")
      ? envDomain
      : "eialkaegra.resend.app";
  const suffix = userId.replace(/-/g, "").slice(0, 12);
  return `${localPart.toLowerCase()}+${suffix}@${validDomain}`;
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`register:${ip}`, 8, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  if (!databaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Set DATABASE_URL in your environment." },
      { status: 503 },
    );
  }

  const json: unknown = await request.json().catch(() => null);
  const parsed = SignUpSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check your name, email, and password.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const cleanEmail = parsed.data.email.trim().toLowerCase();
  const cleanName = parsed.data.name.trim();

  try {
    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in instead." },
        { status: 409 },
      );
    }

    const userId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const assignedAlias = buildAssignedAlias(cleanEmail, userId);

    const user = await prisma.user.create({
      data: {
        id: userId,
        email: cleanEmail,
        passwordHash,
        fullName: cleanName,
        assignedAlias,
        linkedEmails: {
          create: {
            emailAddress: cleanEmail,
            isVerified: false,
          },
        },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        assignedAlias: true,
      },
    });

    // Reminders are only sent once the address owner confirms. A mail problem must not block sign-up.
    const verificationSent = await sendVerificationEmail(userId, cleanEmail).catch((error) => {
      console.error("Could not send the confirmation email", error);
      return false;
    });

    return NextResponse.json({ ok: true, user, verificationSent }, { status: 201 });
  } catch (error) {
    console.error("Account registration failed", error);
    return NextResponse.json(
      { error: "Could not create your account right now. Please try again." },
      { status: 500 },
    );
  }
}
