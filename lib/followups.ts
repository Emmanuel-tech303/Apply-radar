import { prisma } from "@/lib/prisma";

const FOURTEEN_DAYS_MS = 14 * 86_400_000;

/**
 * Keeps the 14-day follow-up lifecycle in sync for any application
 * (manual or email-created) inside a single transaction so concurrent
 * status updates never create duplicate pending reminders.
 */
export async function syncApplicationFollowup(
  applicationId: string,
  status: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (status === "applied") {
      const scheduledFor = new Date(Date.now() + FOURTEEN_DAYS_MS);
      const existing = await tx.followup.findMany({
        where: { applicationId, isSent: false },
        orderBy: { scheduledFor: "desc" },
        select: { id: true },
      });

      if (existing.length > 0) {
        await tx.followup.update({
          where: { id: existing[0].id },
          data: { scheduledFor },
        });
        // Clean up any stray duplicate open follow-ups if present
        if (existing.length > 1) {
          await tx.followup.deleteMany({
            where: { id: { in: existing.slice(1).map((f) => f.id) } },
          });
        }
      } else {
        await tx.followup.create({
          data: { applicationId, scheduledFor, isSent: false },
        });
      }
    } else {
      await tx.followup.deleteMany({
        where: { applicationId, isSent: false },
      });
    }
  });
}
