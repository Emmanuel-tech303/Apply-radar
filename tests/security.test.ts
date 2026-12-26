import { describe, expect, it } from "vitest";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  PatchApplicationSchema,
  SafeHttpUrlSchema,
  UuidSchema,
} from "@/lib/validation";

describe("security validation & rate limiting", () => {
  it("validates UUIDs strictly", () => {
    expect(
      UuidSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success,
    ).toBe(true);
    expect(UuidSchema.safeParse("not-a-uuid").success).toBe(false);
    expect(UuidSchema.safeParse("12345").success).toBe(false);
  });

  it("blocks javascript: and non-http(s) job URLs", () => {
    expect(SafeHttpUrlSchema.safeParse("https://jobs.lever.co/acme").success).toBe(
      true,
    );
    expect(SafeHttpUrlSchema.safeParse("http://localhost:3000/job").success).toBe(
      true,
    );
    expect(SafeHttpUrlSchema.safeParse("").success).toBe(true);
    expect(SafeHttpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(SafeHttpUrlSchema.safeParse("data:text/html,hi").success).toBe(false);
  });

  it("bounds prep_resources size on application patches", () => {
    expect(
      PatchApplicationSchema.safeParse({
        status: "interview",
        prep_resources: Array.from({ length: 10 }, () => ({ title: "Guide" })),
      }).success,
    ).toBe(true);
    expect(
      PatchApplicationSchema.safeParse({
        prep_resources: Array.from({ length: 45 }, () => ({ title: "Guide" })),
      }).success,
    ).toBe(false);
  });

  it("enforces sliding-window rate limits per key", () => {
    const key = `test-limit-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});
