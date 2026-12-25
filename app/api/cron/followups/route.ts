import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { pushConfigured, sendPushToUser } from "@/lib/push";
import { supabaseAdmin, supabaseAdminReady } from "@/lib/supabase-admin";

type DueFollowup = {
  id: string;
  applications: {
    company_name: string;
    job_role: string;
    profiles: { full_name: string | null; id: string };
  };
};

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

async function sendReminderEmail(
  recipient: string,
  subject: string,
  text: string,
): Promise<boolean> {
  // Option A: Gmail / Custom SMTP (free for any recipient without a custom domain)
  if (smtpConfigured()) {
    try {
      const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER!.trim(),
          pass: process.env.SMTP_PASS!.trim(),
        },
      });
      const from =
        process.env.SMTP_FROM?.trim() ||
        `Apply Radar <${process.env.SMTP_USER!.trim()}>`;
      await transporter.sendMail({ from, to: recipient, subject, text });
      return true;
    } catch (err) {
      console.error("SMTP reminder send failed", err);
    }
  }

  // Option B: Resend API (when verified sending domain is configured)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const reminderFrom = process.env.REMINDER_FROM_EMAIL?.trim();
  if (resendKey && reminderFrom) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: reminderFrom,
          to: [recipient],
          subject,
          text,
        }),
      });
      if (response.ok) return true;
    } catch (err) {
      console.error("Resend reminder send failed", err);
    }
  }

  return false;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseAdminReady())
    return NextResponse.json(
      { error: "Server database configuration is missing." },
      { status: 503 },
    );

  const hasAnyChannel =
    pushConfigured() ||
    smtpConfigured() ||
    Boolean(process.env.RESEND_API_KEY && process.env.REMINDER_FROM_EMAIL);

  if (!hasAnyChannel) {
    return NextResponse.json(
      { error: "No reminder delivery channel (Web Push, SMTP, or Resend) is configured." },
      { status: 503 },
    );
  }

  try {
    const due = await supabaseAdmin<DueFollowup[]>(
      `followups?is_sent=eq.false&scheduled_for=lte.${encodeURIComponent(new Date().toISOString())}&applications.status=eq.applied&select=id,applications!inner(company_name,job_role,profiles(full_name,id))&limit=100`,
    );

    let sent = 0;
    let pushSent = 0;
    let emailSent = 0;

    for (const followup of due) {
      const { company_name, job_role, profiles } = followup.applications;

      // 1. Background PWA Push Notification (works even when the user isn't checking email)
      const pushResult = await sendPushToUser(profiles.id, {
        title: `Time to follow up · ${company_name}`,
        body: `It's been 14 days since you applied for ${job_role}. Tap to draft a quick check-in.`,
        url: "/dashboard/followups",
        tag: `followup-${followup.id}`,
      });
      if (pushResult.sent > 0) pushSent += 1;

      // 2. Email Reminder (Gmail SMTP or verified Resend)
      let deliveredEmail = false;
      const emails = await supabaseAdmin<Array<{ email_address: string }>>(
        `linked_emails?user_id=eq.${profiles.id}&is_verified=eq.true&select=email_address&limit=1`,
      );
      const recipient = emails[0]?.email_address;
      if (recipient) {
        const subject = `A gentle nudge: ${company_name}`;
        const text = `Hi${profiles.full_name ? ` ${profiles.full_name}` : ""},\n\nIt has been 14 days since you applied for ${job_role} at ${company_name}. If you have not heard back, you may want to send a short follow-up.\n\nYou’ve got this,\nApply Radar`;
        deliveredEmail = await sendReminderEmail(recipient, subject, text);
        if (deliveredEmail) emailSent += 1;
      }

      if (pushResult.sent > 0 || deliveredEmail) {
        await supabaseAdmin(`followups?id=eq.${followup.id}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ is_sent: true }),
        });
        sent += 1;
      }
    }

    return NextResponse.json({
      processed: due.length,
      sent,
      pushSent,
      emailSent,
    });
  } catch (error) {
    console.error("Follow-up reminder job failed", error);
    return NextResponse.json(
      { error: "Unable to send due follow-up reminders." },
      { status: 500 },
    );
  }
}
