import { describe, expect, it } from "vitest";
import {
  ForwardingVerificationSchema,
  InboundEmailSchema,
  QuickApplicationSchema,
  SignInSchema,
  SignUpSchema,
} from "@/lib/validation";

describe("validation schemas", () => {
  it("validates InboundEmailSchema payloads", () => {
    const ok = InboundEmailSchema.safeParse({
      recipientAlias: "alex+123456@eialkaegra.resend.app",
      sender: "recruiting@stripe.com",
      subject: "Interview Invitation",
      body: "We would love to chat.",
    });
    expect(ok.success).toBe(true);

    const bad = InboundEmailSchema.safeParse({
      recipientAlias: "not-an-email",
      sender: "recruiting@stripe.com",
    });
    expect(bad.success).toBe(false);
  });

  it("requires either verificationCode or verificationLink on ForwardingVerificationSchema", () => {
    const missingBoth = ForwardingVerificationSchema.safeParse({
      recipientAlias: "alex+123456@eialkaegra.resend.app",
    });
    expect(missingBoth.success).toBe(false);

    const withCode = ForwardingVerificationSchema.safeParse({
      recipientAlias: "alex+123456@eialkaegra.resend.app",
      verificationCode: "123456789",
    });
    expect(withCode.success).toBe(true);
  });

  it("validates QuickApplicationSchema, SignInSchema, and SignUpSchema", () => {
    expect(
      QuickApplicationSchema.safeParse({
        companyName: "Stripe",
        jobRole: "Frontend Engineer",
      }).success,
    ).toBe(true);
    expect(
      SignInSchema.safeParse({ email: "a@b.com", password: "secret" }).success,
    ).toBe(true);
    expect(
      SignUpSchema.safeParse({
        name: "Alex",
        email: "a@b.com",
        password: "short",
      }).success,
    ).toBe(false);
    expect(
      SignUpSchema.safeParse({
        name: "Alex",
        email: "a@b.com",
        password: "longenoughpassword",
      }).success,
    ).toBe(true);
  });
});
