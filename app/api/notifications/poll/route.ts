import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { databaseConfigured, prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!databaseConfigured()) {
    return NextResponse.json({ inbound: [], dueFollowup: null });
  }

  const params = new URL(request.url).searchParams;
  const sinceRaw = params.get("since");
  const checkDue = params.get("checkDue") === "1";
  const sinceDate = sinceRaw ? new Date(sinceRaw) : null;
  const validSince =
    sinceDate && !Number.isNaN(sinceDate.getTime()) ? sinceDate : null;

  try {
    const [inboundRows, dueFollowup] = await Promise.all([
      validSince
        ? prisma.application.findMany({
            where: {
              userId,
              source: "email",
              lastUpdatedAt: { gt: validSince },
            },
            orderBy: { lastUpdatedAt: "desc" },
            take: 3,
            select: {
              id: true,
              companyName: true,
              jobRole: true,
              status: true,
              lastUpdatedAt: true,
            },
          })
        : Promise.resolve([]),
      checkDue
        ? prisma.followup.findFirst({
            where: {
              isSent: false,
              scheduledFor: { lte: new Date() },
              application: { userId, status: "applied" },
            },
            select: {
              id: true,
              application: {
                select: {
                  companyName: true,
                  jobRole: true,
                  status: true,
                },
              },
            },
          })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      inbound: inboundRows.map((row) => ({
        id: row.id,
        company_name: row.companyName,
        job_role: row.jobRole,
        status: row.status,
        last_updated_at: row.lastUpdatedAt.toISOString(),
      })),
      dueFollowup: dueFollowup
        ? {
            id: dueFollowup.id,
            company_name: dueFollowup.application.companyName,
            job_role: dueFollowup.application.jobRole,
          }
        : null,
    });
  } catch (error) {
    console.error("Notification poll failed", error);
    return NextResponse.json({ inbound: [], dueFollowup: null });
  }
}
