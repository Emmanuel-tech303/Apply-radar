import crypto from "node:crypto";
import { parseJobEmail } from "@/lib/parser";
import { findPrepResources } from "@/lib/prep-search";
import { sendPushToUser } from "@/lib/push";
import { supabaseAdmin } from "@/lib/supabase-admin";

type ProfileRow = { id: string; assigned_alias: string };
type ApplicationRow = { id: string; job_role?: string };

export interface InboundEmailInput {
  recipientAlias: string;
  sender: string;
  subject: string;
  body: string;
}

export interface ForwardingVerificationInput {
  recipientAlias: string;
  sender?: string;
  verificationCode?: string;
  verificationLink?: string;
}

export function extractFirstEmailAddress(value: string): string {
  const match = value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return (match?.[0] ?? value).trim().toLowerCase();
}

export function extractPlainBody(
  text?: string | null,
  html?: string | null,
): string {
  const trimmedText = text?.trim();
  if (trimmedText) return trimmedText;
  if (!html) return "";
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractGoogleForwardingVerification(
  text: string,
  html?: string | null,
): { verificationCode?: string; verificationLink?: string } {
  const verificationCode = text.match(/\b\d{9}\b/)?.[0];
  const textLinks = text.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
  const htmlLinks = Array.from(
    (html ?? "").matchAll(/href=["'](https?:\/\/[^"']+)["']/gi),
    (match) => match[1].replace(/&amp;/g, "&"),
  );
  const allLinks = [...textLinks, ...htmlLinks];
  const googleLink = allLinks.find((candidate) => Boolean(sanitizeGoogleVerificationLink(candidate)));
  return {
    verificationCode,
    verificationLink: googleLink ?? allLinks[0],
  };
}

export function sanitizeGoogleVerificationLink(
  rawUrl?: string | null,
): string | null {
  if (!rawUrl) return null;
  try {
    const candidate = new URL(rawUrl);
    if (
      candidate.protocol === "https:" &&
      (candidate.hostname === "google.com" ||
        candidate.hostname.endsWith(".google.com"))
    ) {
      return candidate.toString();
    }
  } catch {
    /* Ignore malformed links in the message. */
  }
  return null;
}

export async function findProfileByAlias(
  alias: string,
): Promise<ProfileRow | null> {
  const normalized = extractFirstEmailAddress(alias);
  if (!normalized) return null;
  const profiles = await supabaseAdmin<ProfileRow[]>(
    `profiles?assigned_alias=eq.${encodeURIComponent(normalized)}&select=id,assigned_alias&limit=1`,
  );
  return profiles[0] ?? null;
}

export async function findProfileByAliases(
  aliases: string[],
): Promise<ProfileRow | null> {
  const seen = new Set<string>();
  for (const rawAlias of aliases) {
    const normalized = extractFirstEmailAddress(rawAlias);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    const profile = await findProfileByAlias(normalized);
    if (profile) return profile;
  }
  return null;
}

export async function processInboundJobEmail(
  payload: InboundEmailInput,
  knownProfile?: ProfileRow,
) {
  const profile = knownProfile ?? (await findProfileByAlias(payload.recipientAlias));
  if (!profile) return null;

  const subject = payload.subject ?? "";
  const body = (payload.body ?? "").slice(0, 100_000);
  const cleanSender = extractFirstEmailAddress(payload.sender).slice(0, 254);
  const parsed = parseJobEmail(subject, body, cleanSender);
  if (!parsed.isJobEmail) {
    return {
      ok: true as const,
      ignored: true as const,
      reason: "not_a_job_email" as const,
      details: parsed.reason,
    };
  }
  const resources =
    parsed.status === "interview" || parsed.status === "rejected"
      ? await findPrepResources(
          parsed.jobRole,
          parsed.companyName,
          parsed.status,
          process.env.YOUTUBE_API_KEY,
        )
      : [];

  let existing = await supabaseAdmin<ApplicationRow[]>(
    `applications?user_id=eq.${profile.id}&company_name=ilike.${encodeURIComponent(parsed.companyName)}&job_role=ilike.${encodeURIComponent(parsed.jobRole)}&select=id,job_role&limit=1`,
  );

  // Fallback deduplication: if a follow-up/interview/rejection email omits the
  // exact job title (or parses as "General application"), update the user's most
  // recent application at the same company instead of creating a duplicate row.
  if (
    !existing[0] &&
    parsed.companyName !== "Unknown Company" &&
    (parsed.jobRole === "General application" || parsed.status !== "applied")
  ) {
    existing = await supabaseAdmin<ApplicationRow[]>(
      `applications?user_id=eq.${profile.id}&company_name=ilike.${encodeURIComponent(parsed.companyName)}&order=last_updated_at.desc&select=id,job_role&limit=1`,
    );
  }

  const effectiveJobRole =
    existing[0]?.job_role && parsed.jobRole === "General application"
      ? existing[0].job_role
      : parsed.jobRole;

  const application = {
    user_id: profile.id,
    company_name: parsed.companyName,
    job_role: effectiveJobRole,
    source: "email",
    status: parsed.status,
    last_updated_at: new Date().toISOString(),
    raw_subject: subject.slice(0, 998),
    raw_sender: cleanSender,
    raw_body: body,
    prep_resources: resources,
  };

  let saved: ApplicationRow[];
  if (existing[0]) {
    saved = await supabaseAdmin<ApplicationRow[]>(
      `applications?id=eq.${existing[0].id}&select=id`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(application),
      },
    );
  } else {
    saved = await supabaseAdmin<ApplicationRow[]>("applications?select=id", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(application),
    });
  }

  const applicationId = saved[0]?.id ?? existing[0]?.id;

  // Send background PWA push alert so users know immediately without checking email
  const statusLabels: Record<string, string> = {
    applied: "Applied",
    interview: "Interview",
    offer: "Offer",
    rejected: "Gallery of Trying",
  };
  await sendPushToUser(profile.id, {
    title: `Apply Radar saw your email · ${parsed.companyName}`,
    body: `${effectiveJobRole} updated to ${statusLabels[parsed.status] ?? parsed.status}.`,
    url:
      parsed.status === "interview"
        ? "/dashboard/prep"
        : "/dashboard/applications",
    tag: `inbound-${applicationId ?? Date.now()}`,
  }).catch(() => {});

  return {
    ok: true as const,
    applicationId,
    status: parsed.status,
    company: parsed.companyName,
    resources,
  };
}

export async function processForwardingVerification(
  payload: ForwardingVerificationInput,
  knownProfile?: ProfileRow,
) {
  const profile = knownProfile ?? (await findProfileByAlias(payload.recipientAlias));
  if (!profile) return null;

  // Display the code/link to the signed-in user so they can finish Google's setup.
  // Never follow verification links automatically from an inbound message.
  const safeVerificationLink = sanitizeGoogleVerificationLink(
    payload.verificationLink,
  );
  const verificationCode =
    payload.verificationCode && /^\d{9}$/.test(payload.verificationCode)
      ? payload.verificationCode
      : null;

  if (verificationCode || safeVerificationLink) {
    await supabaseAdmin(`profiles?id=eq.${profile.id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        forwarding_verification_code: verificationCode,
        forwarding_verification_link: safeVerificationLink,
        forwarding_verification_received_at: new Date().toISOString(),
      }),
    });
  }

  return {
    ok: true as const,
    userId: profile.id,
    sender: payload.sender ?? "forwarding-noreply@google.com",
    verificationReceived: Boolean(verificationCode || safeVerificationLink),
  };
}

export function verifySvixSignature(
  rawBody: string,
  headers: Pick<Headers, "get">,
  webhookSecret: string,
  toleranceSeconds = 300,
): boolean {
  const id = headers.get("svix-id") ?? headers.get("webhook-id");
  const timestamp =
    headers.get("svix-timestamp") ?? headers.get("webhook-timestamp");
  const signatureHeader =
    headers.get("svix-signature") ?? headers.get("webhook-signature");

  if (!id || !timestamp || !signatureHeader || !webhookSecret) return false;

  const ts = Number(timestamp);
  if (!Number.isInteger(ts)) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - ts) > toleranceSeconds) return false;

  const secretMaterial = webhookSecret.trim().replace(/^whsec_/, "");
  const secretBytes = Buffer.from(secretMaterial, "base64");
  if (secretBytes.length === 0) return false;

  const signedContent = `${id}.${timestamp}.${rawBody}`;
  const expectedSignature = crypto
    .createHmac("sha256", secretBytes)
    .update(signedContent)
    .digest("base64");
  const expectedBuffer = Buffer.from(expectedSignature, "utf8");

  for (const entry of signatureHeader.trim().split(/\s+/)) {
    const commaIndex = entry.indexOf(",");
    if (commaIndex === -1) continue;
    const version = entry.slice(0, commaIndex);
    const providedSignature = entry.slice(commaIndex + 1);
    if (version !== "v1" || !providedSignature) continue;
    const providedBuffer = Buffer.from(providedSignature, "utf8");
    if (
      providedBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      return true;
    }
  }

  return false;
}
