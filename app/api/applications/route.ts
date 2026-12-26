import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { syncApplicationFollowup } from "@/lib/followups";
import { databaseConfigured, prisma } from "@/lib/prisma";
import { QuickApplicationSchema } from "@/lib/validation";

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
    const rows = await prisma.application.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        companyName: true,
        jobRole: true,
        status: true,
        source: true,
        createdAt: true,
        lastUpdatedAt: true,
        jobUrl: true,
        userNotes: true,
        prepResources: true,
      },
    });

    return NextResponse.json({
      applications: rows.map((row) => ({
        id: row.id,
        company_name: row.companyName,
        job_role: row.jobRole,
        status: row.status,
        source: row.source,
        created_at: row.createdAt.toISOString(),
        last_updated_at: row.lastUpdatedAt.toISOString(),
        job_url: row.jobUrl,
        user_notes: row.userNotes,
        prep_resources: row.prepResources,
      })),
    });
  } catch (error) {
    console.error("Failed to list applications", error);
    return NextResponse.json(
      { error: "Could not load applications." },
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
  const parsed = QuickApplicationSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid application details." },
      { status: 400 },
    );
  }

  const noteValue = parsed.data.notes?.trim() ?? "";
  const jobUrl = /^https?:\/\/\S+$/i.test(noteValue) ? noteValue : null;

  try {
    const created = await prisma.application.create({
      data: {
        userId,
        companyName: parsed.data.companyName,
        jobRole: parsed.data.jobRole,
        source: "manual",
        status: "applied",
        jobUrl,
        userNotes: noteValue && !jobUrl ? noteValue : null,
        lastUpdatedAt: new Date(),
        prepResources: [],
      },
      select: { id: true },
    });

    await syncApplicationFollowup(created.id, "applied");

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to create application", error);
    return NextResponse.json(
      { error: "Could not save the application." },
      { status: 500 },
    );
  }
}
