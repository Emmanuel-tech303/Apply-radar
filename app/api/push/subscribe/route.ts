import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { databaseConfigured, prisma } from "@/lib/prisma";

const PushSubSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(10).max(512),
    auth: z.string().min(10).max(256),
  }),
});

export async function POST(request: Request) {
  if (!databaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 },
    );
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const json: unknown = await request.json().catch(() => null);
  const parsed = PushSubSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid push subscription." },
      { status: 400 },
    );
  }
  try {
    await prisma.pushSubscription.upsert({
      where: { endpoint: parsed.data.endpoint },
      update: {
        userId,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      },
      create: {
        userId,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to store push subscription", error);
    return NextResponse.json(
      { error: "Could not save push subscription." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!databaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 },
    );
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const json = (await request.json().catch(() => null)) as {
    endpoint?: string;
  } | null;
  if (!json?.endpoint) {
    return NextResponse.json({ error: "Missing endpoint." }, { status: 400 });
  }
  try {
    await prisma.pushSubscription.deleteMany({
      where: { userId, endpoint: json.endpoint },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete push subscription", error);
    return NextResponse.json(
      { error: "Could not remove push subscription." },
      { status: 500 },
    );
  }
}
