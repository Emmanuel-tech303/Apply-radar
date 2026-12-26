import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { databaseConfigured, prisma } from "@/lib/prisma";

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
    const rows = await prisma.followup.findMany({
      where: { application: { userId } },
      orderBy: { scheduledFor: "asc" },
      select: {
        id: true,
        scheduledFor: true,
        isSent: true,
        application: {
          select: {
            companyName: true,
            jobRole: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json({
      followups: rows.map((row) => ({
        id: row.id,
        scheduled_for: row.scheduledFor.toISOString(),
        is_sent: row.isSent,
        applications: {
          company_name: row.application.companyName,
          job_role: row.application.jobRole,
          status: row.application.status,
        },
      })),
    });
  } catch (error) {
    console.error("Failed to load followups", error);
    return NextResponse.json(
      { error: "Could not load reminders." },
      { status: 500 },
    );
  }
}
