import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin, supabaseAdminReady } from "@/lib/supabase-admin";

const PushSubSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(10).max(512),
    auth: z.string().min(10).max(256),
  }),
});

async function getAuthenticatedUserId(request: Request): Promise<string | null> {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const bearer = request.headers.get("authorization");
  if (!projectUrl || !anonKey || !bearer?.startsWith("Bearer ")) return null;
  const res = await fetch(`${projectUrl.replace(/\/$/, "")}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: bearer },
    cache: "no-store",
  }).catch(() => null);
  if (!res?.ok) return null;
  const user = (await res.json()) as { id?: string };
  return user.id ?? null;
}

export async function POST(request: Request) {
  if (!supabaseAdminReady()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const json: unknown = await request.json().catch(() => null);
  const parsed = PushSubSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
  }
  try {
    await supabaseAdmin("push_subscriptions?on_conflict=endpoint", {
      method: "POST",
      headers: {
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        user_id: userId,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      }),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to store push subscription", error);
    return NextResponse.json(
      { error: "Could not save push subscription. Ensure push_subscriptions migration is applied." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!supabaseAdminReady()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const json = (await request.json().catch(() => null)) as { endpoint?: string } | null;
  if (!json?.endpoint) {
    return NextResponse.json({ error: "Missing endpoint." }, { status: 400 });
  }
  try {
    await supabaseAdmin(
      `push_subscriptions?user_id=eq.${encodeURIComponent(userId)}&endpoint=eq.${encodeURIComponent(json.endpoint)}`,
      { method: "DELETE", headers: { Prefer: "return=minimal" } },
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete push subscription", error);
    return NextResponse.json({ error: "Could not remove push subscription." }, { status: 500 });
  }
}
