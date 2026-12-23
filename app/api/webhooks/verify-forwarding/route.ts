import { NextResponse } from "next/server";
import { processForwardingVerification } from "@/lib/inbound";
import { supabaseAdminReady } from "@/lib/supabase-admin";
import { ForwardingVerificationSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-webhook-secret") !== secret)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseAdminReady())
    return NextResponse.json(
      { error: "Server database configuration is missing." },
      { status: 503 },
    );
  const json: unknown = await request.json().catch(() => null);
  const validation = ForwardingVerificationSchema.safeParse(json);
  if (!validation.success)
    return NextResponse.json(
      {
        error: "Invalid verification payload.",
        details: validation.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  try {
    const result = await processForwardingVerification(validation.data);
    if (!result)
      return NextResponse.json(
        { error: "No profile is assigned to this alias." },
        { status: 404 },
      );
    return NextResponse.json(result);
  } catch (error) {
    console.error("Forwarding verification lookup failed", error);
    return NextResponse.json(
      { error: "Unable to resolve the forwarding alias." },
      { status: 500 },
    );
  }
}
