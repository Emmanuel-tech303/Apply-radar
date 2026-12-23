import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  extractFirstEmailAddress,
  extractGoogleForwardingVerification,
  extractPlainBody,
  sanitizeGoogleVerificationLink,
  verifySvixSignature,
} from "@/lib/inbound";

function signSvix(
  rawBody: string,
  secret: string,
  id = "msg_test123",
  timestamp = String(Math.floor(Date.now() / 1000)),
) {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const sig = crypto
    .createHmac("sha256", key)
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest("base64");
  return new Headers({
    "svix-id": id,
    "svix-timestamp": timestamp,
    "svix-signature": `v1,${sig}`,
  });
}

describe("inbound helpers", () => {
  it("extracts bare email address from display-name format", () => {
    expect(
      extractFirstEmailAddress("Google Forwarding <Forwarding-NoReply@Google.com>"),
    ).toBe("forwarding-noreply@google.com");
    expect(extractFirstEmailAddress("user+123@eialkaegra.resend.app")).toBe(
      "user+123@eialkaegra.resend.app",
    );
  });

  it("strips style/script/html tags when plain text is missing", () => {
    const plain = extractPlainBody(
      null,
      "<style>.a{color:red}</style><script>alert(1)</script><div>Hello <b>Candidate</b></div>",
    );
    expect(plain).toBe("Hello Candidate");
  });

  it("extracts Google 9-digit verification code and safe google.com link", () => {
    const text =
      "Confirmation code: 849210673. Or click https://mail-settings.google.com/mail/vf-123456 to confirm.";
    const extracted = extractGoogleForwardingVerification(text);
    expect(extracted.verificationCode).toBe("849210673");
    expect(extracted.verificationLink).toBe(
      "https://mail-settings.google.com/mail/vf-123456",
    );
  });

  it("rejects non-Google or non-HTTPS verification links", () => {
    expect(
      sanitizeGoogleVerificationLink("https://evil-google.com/phish"),
    ).toBeNull();
    expect(
      sanitizeGoogleVerificationLink("http://mail.google.com/insecure"),
    ).toBeNull();
    expect(
      sanitizeGoogleVerificationLink("https://mail.google.com/mail/vf-ok"),
    ).toBe("https://mail.google.com/mail/vf-ok");
  });

  it("verifies valid Svix HMAC-SHA256 webhook signatures", () => {
    const secret = `whsec_${Buffer.from("super-secret-signing-key-bytes").toString("base64")}`;
    const body = JSON.stringify({ type: "email.received", data: { email_id: "e1" } });
    const headers = signSvix(body, secret);
    expect(verifySvixSignature(body, headers, secret)).toBe(true);
  });

  it("supports rotated multi-signature headers", () => {
    const secret = `whsec_${Buffer.from("active-key-bytes").toString("base64")}`;
    const body = '{"type":"email.received"}';
    const headers = signSvix(body, secret);
    headers.set(
      "svix-signature",
      `v1,invalidOldSig== ${headers.get("svix-signature")}`,
    );
    expect(verifySvixSignature(body, headers, secret)).toBe(true);
  });

  it("rejects tampered payloads and expired timestamps", () => {
    const secret = `whsec_${Buffer.from("super-secret-signing-key-bytes").toString("base64")}`;
    const body = '{"type":"email.received"}';
    const headers = signSvix(body, secret);
    expect(verifySvixSignature('{"type":"tampered"}', headers, secret)).toBe(false);

    const oldTs = String(Math.floor(Date.now() / 1000) - 600);
    const expiredHeaders = signSvix(body, secret, "msg_old", oldTs);
    expect(verifySvixSignature(body, expiredHeaders, secret)).toBe(false);
  });
});
