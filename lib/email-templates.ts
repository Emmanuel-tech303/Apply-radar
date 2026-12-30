export interface EmailTemplate {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmailShell({
  preheader,
  eyebrow,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footnote,
}: {
  preheader: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  footnote: string;
}): string {
  const safePreheader = escapeHtml(preheader);
  const safeEyebrow = escapeHtml(eyebrow);
  const safeHeading = escapeHtml(heading);
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeCtaUrl = escapeHtml(ctaUrl);
  const safeFootnote = escapeHtml(footnote);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#F6F3EC;color:#152922;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${safePreheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F6F3EC;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;">
          <tr>
            <td style="padding:0 4px 20px 4px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="width:28px;height:28px;border-radius:8px;background-color:#152922;text-align:center;vertical-align:middle;color:#F6F3EC;font-weight:700;font-size:14px;">
                    A
                  </td>
                  <td style="padding-left:10px;font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#152922;">
                    apply<span style="font-weight:400;color:#55635D;">radar</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#FFFFFF;border:1px solid #E2DDD2;border-radius:18px;padding:32px 28px;">
              <p style="margin:0 0 12px 0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#C85A32;">
                ${safeEyebrow}
              </p>
              <h1 style="margin:0 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;font-weight:400;color:#152922;">
                ${safeHeading}
              </h1>
              <div style="margin:0 0 24px 0;font-size:15px;line-height:1.65;color:#3E4D47;">
                ${bodyHtml}
              </div>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td style="border-radius:999px;background-color:#152922;">
                    <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:600;color:#F6F3EC;text-decoration:none;">
                      ${safeCtaLabel} &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;padding-top:16px;border-top:1px solid #EFECE4;font-size:12px;line-height:1.6;color:#6E7A75;">
                ${safeFootnote}
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 4px 0 4px;font-size:12px;line-height:1.5;color:#7A847F;">
              Apply Radar &middot; Calm, automatic job search tracking &middot; &copy; 2026 Aemmanuel
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildVerificationEmail({
  verifyUrl,
}: {
  verifyUrl: string;
}): EmailTemplate {
  const subject = "Confirm your email for Apply Radar reminders";
  const text = `Confirm that you want follow-up reminders sent to this address:\n\n${verifyUrl}\n\nThe link works for 24 hours. If you did not sign up for Apply Radar, ignore this message and nothing will be sent to you.`;

  const html = renderEmailShell({
    preheader: "Confirm your address to turn on 14-day follow-up reminders.",
    eyebrow: "EMAIL CONFIRMATION",
    heading: "Confirm your address for reminders.",
    bodyHtml:
      "<p style=\"margin:0 0 12px 0;\">Click the button below to confirm that you want Apply Radar to send 14-day follow-up nudges to this inbox.</p><p style=\"margin:0;\">This confirmation link expires in <strong>24 hours</strong>.</p>",
    ctaLabel: "Confirm my email",
    ctaUrl: verifyUrl,
    footnote:
      "If you did not sign up for Apply Radar, you can safely ignore this message and nothing else will be sent to you.",
  });

  return { subject, text, html };
}

export function buildFollowupReminderEmail({
  fullName,
  companyName,
  jobRole,
  followupsUrl,
}: {
  fullName?: string | null;
  companyName: string;
  jobRole: string;
  followupsUrl: string;
}): EmailTemplate {
  const firstName = fullName?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hi ${firstName},` : "Hi there,";
  const safeCompany = escapeHtml(companyName);
  const safeRole = escapeHtml(jobRole);
  const safeGreeting = escapeHtml(greeting);

  const subject = `A gentle nudge: ${companyName}`;
  const text = `${greeting}\n\nIt has been 14 days since you applied for ${jobRole} at ${companyName}. If you have not heard back yet, a brief check-in note can keep your application top of mind.\n\nOpen your follow-ups: ${followupsUrl}\n\nYou've got this,\nApply Radar`;

  const html = renderEmailShell({
    preheader: `It has been 14 days since you applied for ${jobRole} at ${companyName}.`,
    eyebrow: "14-DAY FOLLOW-UP NUDGE",
    heading: `Time to check in with ${companyName}.`,
    bodyHtml: `<p style="margin:0 0 12px 0;">${safeGreeting}</p>
<p style="margin:0 0 14px 0;">It has been <strong>14 days</strong> since you applied for <strong>${safeRole}</strong> at <strong>${safeCompany}</strong>.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F6F3EC;border:1px solid #E2DDD2;border-radius:12px;margin:0 0 14px 0;">
  <tr>
    <td style="padding:14px 16px;font-size:13px;line-height:1.55;color:#152922;">
      <strong>Quick tip:</strong> A two-sentence check-in reiterating your interest is often all it takes to bring your application back to the top of the recruiter's queue.
    </td>
  </tr>
</table>`,
    ctaLabel: "Draft follow-up",
    ctaUrl: followupsUrl,
    footnote:
      "You can pause or manage reminder emails anytime inside Apply Radar → Email & Setup.",
  });

  return { subject, text, html };
}
