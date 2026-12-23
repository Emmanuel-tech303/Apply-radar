import { NextResponse } from "next/server";
import { z } from "zod";
import {
  extractFirstEmailAddress,
  extractGoogleForwardingVerification,
  extractPlainBody,
  findProfileByAliases,
  processForwardingVerification,
  processInboundJobEmail,
  verifySvixSignature,
} from "@/lib/inbound";
import { supabaseAdminReady } from "@/lib/supabase-admin";

const ResendWebhookEventSchema = z.object({
  type: z.string(),
  data: z
    .object({
      email_id: z.string().min(1).optional(),
      from: z.string().optional(),
      to: z.array(z.string()).optional(),
      cc: z.array(z.string()).optional(),
      bcc: z.array(z.string()).optional(),
      subject: z.string().optional(),
    })
    .optional(),
});

type ResendReceivedEmail = {
  id: string;
  from?: string | null;
  to?: string[] | null;
  cc?: string[] | null;
  bcc?: string[] | null;
  subject?: string | null;
  text?: string | null;
  html?: string | null;
};

export async function POST(request: Request) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!webhookSecret || !resendApiKey) {
    return NextResponse.json(
      { error: "Resend inbound webhook configuration is missing." },
      { status: 503 },
    );
  }
  if (!supabaseAdminReady()) {
    return NextResponse.json(
      { error: "Server database configuration is missing." },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  if (!verifySvixSignature(rawBody, request.headers, webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsedEvent = ResendWebhookEventSchema.safeParse(parsedJson);
  if (!parsedEvent.success) {
    return NextResponse.json({ error: "Invalid Resend event payload." }, { status: 400 });
  }

  const { type, data } = parsedEvent.data;
  if (type !== "email.received") {
    return NextResponse.json({ ok: true, ignored: true, type });
  }

  const emailId = data?.email_id;
  if (!emailId) {
    return NextResponse.json({ error: "Missing email_id in Resend event." }, { status: 400 });
  }

  try {
    const emailResponse = await fetch(
      `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`,
      {
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
        },
        cache: "no-store",
      },
    );

    if (!emailResponse.ok) {
      const errorBody = await emailResponse.text();
      throw new Error(
        `Failed to fetch received email from Resend (${emailResponse.status}): ${errorBody}`,
      );
    }

    const received = (await emailResponse.json()) as ResendReceivedEmail;
    const candidateRecipients = [
      ...(received.to ?? []),
      ...(data?.to ?? []),
      ...(received.cc ?? []),
      ...(data?.cc ?? []),
      ...(received.bcc ?? []),
      ...(data?.bcc ?? []),
    ];

    const profile = await findProfileByAliases(candidateRecipients);
    if (!profile) {
      // Return 200 so unsolicited mail to unknown aliases does not trigger endless webhook retries.
      return NextResponse.json({
        ok: true,
        ignored: true,
        reason: "no_matching_profile",
      });
    }

    const sender = extractFirstEmailAddress(received.from ?? data?.from ?? "");
    const subject = received.subject ?? data?.subject ?? "";
    const body = extractPlainBody(received.text, received.html);

    if (sender === "forwarding-noreply@google.com") {
      const { verificationCode, verificationLink } =
        extractGoogleForwardingVerification(body, received.html);
      const verificationResult = await processForwardingVerification(
        {
          recipientAlias: profile.assigned_alias,
          sender,
          verificationCode,
          verificationLink,
        },
        profile,
      );
      return NextResponse.json(verificationResult);
    }

    const inboundResult = await processInboundJobEmail(
      {
        recipientAlias: profile.assigned_alias,
        sender: sender || "unknown@sender.invalid",
        subject,
        body,
      },
      profile,
    );

    return NextResponse.json(inboundResult);
  } catch (error) {
    console.error("Resend inbound email processing failed", error);
    return NextResponse.json(
      { error: "Unable to process the inbound Resend email." },
      { status: 500 },
    );
  }
}
