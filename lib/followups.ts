import { prisma } from "@/lib/prisma";

const FOURTEEN_DAYS_MS = 14 * 86_400_000;

/**
 * Keeps the 14-day follow-up lifecycle in sync for any application
 * (manual or email-created), without relying on database-specific triggers.
 */
export async function syncApplicationFollowup(
  applicationId: string,
  status: string,
): Promise<void> {
  if (status === "applied") {
    const scheduledFor = new Date(Date.now() + FOURTEEN_DAYS_MS);
    const existing = await prisma.followup.findFirst({
      where: { applicationId, isSent: false },
      select: { id: true },
    });
    if (existing) {
      await prisma.followup.update({
        where: { id: existing.id },
        data: { scheduledFor },
      });
    } else {
      await prisma.followup.create({
        data: { applicationId, scheduledFor, isSent: false },
      });
    }
  } else {
    await prisma.followup.deleteMany({
      where: { applicationId, isSent: false },
    });
  }
}
