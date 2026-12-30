import { NextResponse } from "next/server";
import { buildFollowupReminderEmail } from "@/lib/email-templates";
import { getAppOrigin } from "@/lib/email-verification";
import { databaseConfigured, prisma } from "@/lib/prisma";
import { mailConfigured, sendEmail } from "@/lib/mail";
import { pushConfigured, sendPushToUser } from "@/lib/push";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!databaseConfigured())
    return NextResponse.json(
      { error: "Server database configuration is missing." },
      { status: 503 },
    );

  const hasAnyChannel = pushConfigured() || mailConfigured();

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
        const origin = getAppOrigin() ?? "https://applied-radar.vercel.app";
        const template = buildFollowupReminderEmail({
          fullName: user.fullName,
          companyName,
          jobRole,
          followupsUrl: `${origin}/dashboard/followups`,
        });
        deliveredEmail = await sendEmail(
          recipient,
          template.subject,
          template.text,
          template.html,
        );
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
