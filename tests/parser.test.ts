import { describe, expect, it } from "vitest";
import { parseJobEmail } from "@/lib/parser";

describe("parseJobEmail", () => {
  it("detects an applied confirmation email with company and role", () => {
    const parsed = parseJobEmail(
      "Thank you for applying for Frontend Engineer at Stripe",
      "We have received your application for the role of Frontend Engineer at Stripe.",
    );
    expect(parsed.status).toBe("applied");
    expect(parsed.companyName).toBe("Stripe");
    expect(parsed.jobRole).toBe("Frontend Engineer");
  });

  it("detects an interview invitation email", () => {
    const parsed = parseJobEmail(
      "Interview invitation at Linear",
      "Hi Alex, we would love to schedule time for a screening call for Product Designer at Linear.",
    );
    expect(parsed.status).toBe("interview");
    expect(parsed.companyName).toBe("Linear");
    expect(parsed.jobRole).toBe("Product Designer");
  });

  it("detects an offer email", () => {
    const parsed = parseJobEmail(
      "Congratulations! Offer letter from Vercel",
      "We are pleased to offer you the position of Senior Backend Engineer at Vercel.",
    );
    expect(parsed.status).toBe("offer");
    expect(parsed.companyName).toBe("Vercel");
    expect(parsed.jobRole).toBe("Senior Backend Engineer");
  });

  it("detects a rejection email and strips HTML tags", () => {
    const parsed = parseJobEmail(
      "Update regarding your application at Notion",
      "<p>Thank you for your interest in the role of <strong>Data Analyst</strong> at Notion. Unfortunately, we are pursuing other candidates.</p>",
    );
    expect(parsed.status).toBe("rejected");
    expect(parsed.companyName).toBe("Notion");
    expect(parsed.jobRole).toBe("Data Analyst");
  });

  it("falls back safely on sparse emails", () => {
    const parsed = parseJobEmail("Hello", "Just checking in.");
    expect(parsed.status).toBe("applied");
    expect(parsed.companyName).toBe("Unknown Company");
    expect(parsed.jobRole).toBe("General application");
  });
});
