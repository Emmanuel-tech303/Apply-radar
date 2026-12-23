import { NextResponse } from "next/server";
import { processInboundJobEmail } from "@/lib/inbound";
import { supabaseAdminReady } from "@/lib/supabase-admin";
import { InboundEmailSchema } from "@/lib/validation";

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
  const validation = InboundEmailSchema.safeParse(json);
  if (!validation.success)
    return NextResponse.json(
      {
        error: "Invalid inbound email payload.",
        details: validation.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  try {
    const result = await processInboundJobEmail(validation.data);
    if (!result)
      return NextResponse.json(
        { error: "No profile is assigned to this alias." },
        { status: 404 },
      );
    return NextResponse.json(result);
  } catch (error) {
    console.error("Inbound email processing failed", error);
    return NextResponse.json(
      { error: "Unable to process the inbound email." },
      { status: 500 },
    );
  }
}
