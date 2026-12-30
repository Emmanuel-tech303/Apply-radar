import { beforeAll, describe, expect, it } from "vitest";
import { createVerificationToken, readVerificationToken } from "@/lib/email-verification";

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret";
});

describe("email confirmation tokens", () => {
  const token = () => createVerificationToken("user-1", "a@example.com", 1_000);

  it("accepts a fresh token", () => {
    expect(readVerificationToken(token(), 2_000)).toEqual({ userId: "user-1", email: "a@example.com" });
  });

  it("rejects an expired token", () => {
    expect(readVerificationToken(token(), 1_000 + 24 * 3_600_000)).toBeNull();
  });

  it("rejects a token whose address was changed", () => {
    const [, signature] = token().split(".");
    const forged = Buffer.from(
      JSON.stringify({ userId: "user-1", email: "victim@example.com", expires: 9e15 }),
    ).toString("base64url");
    expect(readVerificationToken(`${forged}.${signature}`)).toBeNull();
    expect(readVerificationToken("nonsense")).toBeNull();
  });
});
