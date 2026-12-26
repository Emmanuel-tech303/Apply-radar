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
    const [user, applications, followups, totalCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { fullName: true, email: true },
      }),
      prisma.application.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          companyName: true,
          jobRole: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.followup.findMany({
        where: {
          isSent: false,
          scheduledFor: { lte: new Date() },
          application: { userId, status: "applied" },
        },
        orderBy: { scheduledFor: "asc" },
        select: {
          id: true,
          scheduledFor: true,
          application: {
            select: {
              companyName: true,
              jobRole: true,
              status: true,
            },
          },
        },
      }),
      prisma.application.count({ where: { userId } }),
    ]);

    return NextResponse.json({
      fullName: user?.fullName ?? session.user?.name ?? null,
      email: user?.email ?? session.user?.email ?? "",
      totalCount,
      applications: applications.map((a) => ({
        id: a.id,
        company_name: a.companyName,
        job_role: a.jobRole,
        status: a.status,
        created_at: a.createdAt.toISOString(),
      })),
      dueFollowups: followups.map((f) => ({
        id: f.id,
        scheduled_for: f.scheduledFor.toISOString(),
        applications: {
          company_name: f.application.companyName,
          job_role: f.application.jobRole,
          status: f.application.status,
        },
      })),
    });
  } catch (error) {
    console.error("Dashboard load failed", error);
    return NextResponse.json(
      { error: "Could not load dashboard data." },
      { status: 500 },
    );
  }
}
