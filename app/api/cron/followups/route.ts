import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { databaseConfigured, prisma } from "@/lib/prisma";
import { pushConfigured, sendPushToUser } from "@/lib/push";

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

async function sendReminderEmail(
  recipient: string,
  subject: string,
  text: string,
): Promise<boolean> {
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
  if (!databaseConfigured())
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
      {
        error:
          "No reminder delivery channel (Web Push, SMTP, or Resend) is configured.",
      },
      { status: 503 },
    );
  }

  try {
    const due = await prisma.followup.findMany({
      where: {
        isSent: false,
        scheduledFor: { lte: new Date() },
        application: { status: "applied" },
      },
      include: {
        application: {
          select: {
            companyName: true,
            jobRole: true,
            user: {
              select: {
                id: true,
                fullName: true,
                linkedEmails: {
                  where: { isVerified: true },
                  select: { emailAddress: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
      take: 100,
    });

    let sent = 0;
    let pushSent = 0;
    let emailSent = 0;

    for (const followup of due) {
      const { companyName, jobRole, user } = followup.application;

      const pushResult = await sendPushToUser(user.id, {
        title: `Time to follow up · ${companyName}`,
        body: `It's been 14 days since you applied for ${jobRole}. Tap to draft a quick check-in.`,
        url: "/dashboard/followups",
        tag: `followup-${followup.id}`,
      });
      if (pushResult.sent > 0) pushSent += 1;

      let deliveredEmail = false;
      const recipient = user.linkedEmails[0]?.emailAddress;
      if (recipient) {
        const subject = `A gentle nudge: ${companyName}`;
        const text = `Hi${user.fullName ? ` ${user.fullName}` : ""},\n\nIt has been 14 days since you applied for ${jobRole} at ${companyName}. If you have not heard back, you may want to send a short follow-up.\n\nYou’ve got this,\nApply Radar`;
        deliveredEmail = await sendReminderEmail(recipient, subject, text);
        if (deliveredEmail) emailSent += 1;
      }

      if (pushResult.sent > 0 || deliveredEmail) {
        await prisma.followup.update({
          where: { id: followup.id },
          data: { isSent: true },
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
