import { describe, expect, it } from "vitest";
import { parseJobEmail } from "@/lib/parser";

describe("parseJobEmail", () => {
  it("detects an applied confirmation email with company and role", () => {
    const parsed = parseJobEmail(
      "Thank you for applying for Frontend Engineer at Stripe",
      "We have received your application for the role of Frontend Engineer at Stripe.",
      "recruiting@stripe.com",
    );
    expect(parsed.isJobEmail).toBe(true);
    expect(parsed.status).toBe("applied");
    expect(parsed.companyName).toBe("Stripe");
    expect(parsed.jobRole).toBe("Frontend Engineer");
  });

  it("detects an interview invitation and coding assessment emails", () => {
    const invite = parseJobEmail(
      "Interview invitation at Linear",
      "Hi Alex, we would love to schedule time for a screening call for Product Designer at Linear.",
      "talent@linear.app",
    );
    expect(invite.isJobEmail).toBe(true);
    expect(invite.status).toBe("interview");
    expect(invite.companyName).toBe("Linear");
    expect(invite.jobRole).toBe("Product Designer");

    const assessment = parseJobEmail(
      "Your HackerRank technical assessment",
      "Please complete the coding challenge for Backend Engineer.",
      "no-reply@hackerrank.com",
    );
    expect(assessment.isJobEmail).toBe(true);
    expect(assessment.status).toBe("interview");
  });

  it("detects an offer email", () => {
    const parsed = parseJobEmail(
      "Congratulations! Offer letter from Vercel",
      "We are pleased to offer you the position of Senior Backend Engineer at Vercel.",
      "people@vercel.com",
    );
    expect(parsed.isJobEmail).toBe(true);
    expect(parsed.status).toBe("offer");
    expect(parsed.companyName).toBe("Vercel");
    expect(parsed.jobRole).toBe("Senior Backend Engineer");
  });

  it("detects diverse rejection phrasings and strips HTML tags", () => {
    const r1 = parseJobEmail(
      "Update regarding your application at Notion",
      "<p>Thank you for your interest in the role of <strong>Data Analyst</strong> at Notion. Unfortunately, we are pursuing other candidates.</p>",
      "careers@notion.so",
    );
    expect(r1.isJobEmail).toBe(true);
    expect(r1.status).toBe("rejected");
    expect(r1.companyName).toBe("Notion");
    expect(r1.jobRole).toBe("Data Analyst");

    const r2 = parseJobEmail(
      "Your application update",
      "After careful consideration, we have decided not to move forward and will keep your resume on file for future opportunities.",
      "no-reply@greenhouse.io",
    );
    expect(r2.isJobEmail).toBe(true);
    expect(r2.status).toBe("rejected");

    const r3 = parseJobEmail(
      "Update from Figma",
      "The position has been filled. We wish you all the best in your job search.",
      "recruiting@figma.com",
    );
    expect(r3.isJobEmail).toBe(true);
    expect(r3.status).toBe("rejected");
    expect(r3.companyName).toBe("Figma");
  });

  it("rejects non-job emails like receipts, OTPs, newsletters, and casual notes", () => {
    const receipt = parseJobEmail(
      "Your order #94821 has shipped!",
      "Your tracking number is 1Z999AA10123456784. Receipt for your payment attached.",
      "orders@amazon.com",
    );
    expect(receipt.isJobEmail).toBe(false);

    const otp = parseJobEmail(
      "Your one-time passcode",
      "Your verification code is 492810. Do not share this 2FA code.",
      "security@bank.com",
    );
    expect(otp.isJobEmail).toBe(false);

    const newsletter = parseJobEmail(
      "Weekly Digest — 40% off your order!",
      "Limited time discount! Unsubscribe from this newsletter anytime.",
      "news@shop.com",
    );
    expect(newsletter.isJobEmail).toBe(false);

    const sparse = parseJobEmail("Hello", "Just checking in.", "friend@gmail.com");
    expect(sparse.isJobEmail).toBe(false);
    expect(sparse.companyName).toBe("Unknown Company");
    expect(sparse.jobRole).toBe("General application");
  });
});
