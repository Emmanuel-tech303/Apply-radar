import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { syncApplicationFollowup } from "@/lib/followups";
import { databaseConfigured, prisma } from "@/lib/prisma";

const PatchApplicationSchema = z.object({
  company_name: z.string().trim().min(1).max(100).optional(),
  job_role: z.string().trim().min(1).max(120).optional(),
  status: z.enum(["applied", "interview", "offer", "rejected"]).optional(),
  job_url: z.string().trim().max(2000).nullable().optional(),
  user_notes: z.string().trim().max(1500).nullable().optional(),
  prep_resources: z.array(z.unknown()).optional(),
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
  const json: unknown = await request.json().catch(() => null);
  const parsed = PatchApplicationSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  try {
    const existing = await prisma.application.findFirst({
      where: { id, userId },
      select: { id: true, status: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const updateData: Prisma.ApplicationUpdateInput = {
      lastUpdatedAt: new Date(),
    };
    if (parsed.data.company_name !== undefined)
      updateData.companyName = parsed.data.company_name;
    if (parsed.data.job_role !== undefined)
      updateData.jobRole = parsed.data.job_role;
    if (parsed.data.status !== undefined)
      updateData.status = parsed.data.status;
    if (parsed.data.job_url !== undefined)
      updateData.jobUrl = parsed.data.job_url;
    if (parsed.data.user_notes !== undefined)
      updateData.userNotes = parsed.data.user_notes;
    if (parsed.data.prep_resources !== undefined) {
      updateData.prepResources =
        parsed.data.prep_resources as unknown as Prisma.InputJsonValue;
    }

    const updated = await prisma.application.update({
      where: { id: existing.id },
      data: updateData,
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

    if (
      parsed.data.status !== undefined &&
      parsed.data.status !== existing.status
    ) {
      await syncApplicationFollowup(existing.id, parsed.data.status);
    }

    return NextResponse.json({
      ok: true,
      application: {
        id: updated.id,
        company_name: updated.companyName,
        job_role: updated.jobRole,
        status: updated.status,
        source: updated.source,
        created_at: updated.createdAt.toISOString(),
        last_updated_at: updated.lastUpdatedAt.toISOString(),
        job_url: updated.jobUrl,
        user_notes: updated.userNotes,
        prep_resources: updated.prepResources,
      },
    });
  } catch (error) {
    console.error("Failed to update application", error);
    return NextResponse.json(
      { error: "Could not save changes." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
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

  try {
    const deleted = await prisma.application.deleteMany({
      where: { id, userId },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete application", error);
    return NextResponse.json(
      { error: "Could not delete application." },
      { status: 500 },
    );
  }
}
