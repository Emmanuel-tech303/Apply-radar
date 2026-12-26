import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { databaseConfigured, prisma } from "@/lib/prisma";
import { UuidSchema } from "@/lib/validation";

const PatchFollowupSchema = z.object({
  is_sent: z.boolean().optional(),
  scheduled_for: z.string().datetime().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!databaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid reminder ID." }, { status: 400 });
  }
  const json: unknown = await request.json().catch(() => null);
  const parsed = PatchFollowupSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reminder update." }, { status: 400 });
  }

  try {
    const existing = await prisma.followup.findFirst({
      where: { id, application: { userId } },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Reminder not found." }, { status: 404 });
    }

    await prisma.followup.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.is_sent !== undefined ? { isSent: parsed.data.is_sent } : {}),
        ...(parsed.data.scheduled_for !== undefined
          ? { scheduledFor: new Date(parsed.data.scheduled_for) }
          : {}),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to update followup", error);
    return NextResponse.json(
      { error: "Could not update reminder." },
      { status: 500 },
    );
  }
}
