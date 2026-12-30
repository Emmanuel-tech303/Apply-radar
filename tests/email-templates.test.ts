import { describe, expect, it } from "vitest";
import {
  buildFollowupReminderEmail,
  buildVerificationEmail,
} from "@/lib/email-templates";

describe("branded email templates", () => {
  it("builds multipart verification email with escaped link", () => {
    const email = buildVerificationEmail({
      verifyUrl: "https://applied-radar.vercel.app/verify-email?token=abc&x=1",
    });
    expect(email.subject).toContain("Confirm your email");
    expect(email.text).toContain("https://applied-radar.vercel.app/verify-email?token=abc&x=1");
    expect(email.html).toContain("https://applied-radar.vercel.app/verify-email?token=abc&amp;x=1");
    expect(email.html).toContain("#152922");
    expect(email.html).toContain("Aemmanuel");
  });

  it("escapes user-controlled company and role names in follow-up HTML", () => {
    const email = buildFollowupReminderEmail({
      fullName: "Kazeem <script>",
      companyName: 'Acme & Co <img src=x onerror=alert(1)>',
      jobRole: "Frontend & UI Engineer",
      followupsUrl: "https://applied-radar.vercel.app/dashboard/followups",
    });
    expect(email.subject).toBe('A gentle nudge: Acme & Co <img src=x onerror=alert(1)>');
    expect(email.html).not.toContain("<script>");
    expect(email.html).not.toContain("<img src=x");
    expect(email.html).toContain("Hi Kazeem,");
    expect(email.html).toContain("Acme &amp; Co &lt;img src=x onerror=alert(1)&gt;");
    expect(email.html).toContain("Frontend &amp; UI Engineer");
  });
});
