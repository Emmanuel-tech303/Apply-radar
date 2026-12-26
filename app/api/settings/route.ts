import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { databaseConfigured, prisma } from "@/lib/prisma";

const ReminderToggleSchema = z.object({
  connect: z.boolean(),
  existingId: z.string().uuid().optional(),
});

export async function GET() {
  if (!databaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        fullName: true,
        assignedAlias: true,
        forwardingVerificationCode: true,
        forwardingVerificationLink: true,
        linkedEmails: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            emailAddress: true,
            isVerified: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    return NextResponse.json({
      accountEmail: user.email,
      fullName: user.fullName,
      assigned_alias: user.assignedAlias,
      forwarding_verification_code: user.forwardingVerificationCode,
      forwarding_verification_link: user.forwardingVerificationLink,
      linkedEmails: user.linkedEmails.map((item) => ({
        id: item.id,
        email_address: item.emailAddress,
        is_verified: item.isVerified,
      })),
    });
  } catch (error) {
    console.error("Failed to load settings", error);
    return NextResponse.json(
      { error: "Could not load account settings." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!databaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json: unknown = await request.json().catch(() => null);
  const parsed = ReminderToggleSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (parsed.data.connect) {
      await prisma.linkedEmail.upsert({
        where: {
          userId_emailAddress: {
            userId,
            emailAddress: user.email,
          },
        },
        update: { isVerified: true },
        create: {
          userId,
          emailAddress: user.email,
          isVerified: true,
        },
      });
    } else if (parsed.data.existingId) {
      await prisma.linkedEmail.deleteMany({
        where: { id: parsed.data.existingId, userId },
      });
    }

    const linked = await prisma.linkedEmail.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, emailAddress: true, isVerified: true },
    });

    return NextResponse.json({
      ok: true,
      linkedEmails: linked.map((item) => ({
        id: item.id,
        email_address: item.emailAddress,
        is_verified: item.isVerified,
      })),
    });
  } catch (error) {
    console.error("Failed to toggle reminder email", error);
    return NextResponse.json(
      { error: "Could not update reminder settings." },
      { status: 500 },
    );
  }
}
