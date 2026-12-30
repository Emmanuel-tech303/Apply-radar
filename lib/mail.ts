import nodemailer from "nodemailer";

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

export function mailConfigured(): boolean {
  return (
    smtpConfigured() ||
    Boolean(process.env.RESEND_API_KEY?.trim() && process.env.REMINDER_FROM_EMAIL?.trim())
  );
}

/** Sends multipart (text + optional HTML) email through SMTP, falling back to Resend. */
export async function sendEmail(
  recipient: string,
  subject: string,
  text: string,
  html?: string,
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
        process.env.SMTP_FROM?.trim() || `Apply Radar <${process.env.SMTP_USER!.trim()}>`;
      await transporter.sendMail({
        from,
        to: recipient,
        subject,
        text,
        ...(html ? { html } : {}),
      });
      return true;
    } catch (err) {
      console.error("SMTP send failed", err);
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.REMINDER_FROM_EMAIL?.trim();
  if (resendKey && from) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [recipient],
          subject,
          text,
          ...(html ? { html } : {}),
        }),
      });
      if (response.ok) return true;
    } catch (err) {
      console.error("Resend send failed", err);
    }
  }

  return false;
}
