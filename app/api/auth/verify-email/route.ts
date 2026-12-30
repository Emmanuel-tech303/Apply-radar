import { NextResponse } from "next/server";
import { z } from "zod";
import { readVerificationToken } from "@/lib/email-verification";
import { databaseConfigured, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const BodySchema = z.object({ token: z.string().min(1).max(2_000) });

// POST only: mail scanners open links, and a GET that confirmed would let them do it for the user.
export async function POST(request: Request) {
  if (!checkRateLimit(`verify:${getClientIp(request)}`, 20, 15 * 60_000).allowed) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  if (!databaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  const claim = parsed.success ? readVerificationToken(parsed.data.token) : null;
  if (!claim) {
    return NextResponse.json({ error: "This link is invalid or has expired." }, { status: 400 });
  }

  try {
    const { count } = await prisma.linkedEmail.updateMany({
      where: { userId: claim.userId, emailAddress: claim.email },
      data: { isVerified: true },
    });
    if (!count) {
      return NextResponse.json({ error: "This address is no longer connected." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Email confirmation failed", error);
    return NextResponse.json({ error: "Could not confirm your email." }, { status: 500 });
  }
}
