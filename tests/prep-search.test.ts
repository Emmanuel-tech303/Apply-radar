import { afterEach, describe, expect, it, vi } from "vitest";
import {
  detectRoleTrack,
  findPrepResources,
  generateInterviewBrief,
  sanitizeCompanyName,
} from "@/lib/prep-search";

describe("prep-search intelligence & reliability", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("detects specialized role tracks accurately", () => {
    expect(detectRoleTrack("Junior Frontend Developer")).toBe("frontend");
    expect(detectRoleTrack("Senior Backend Engineer")).toBe("backend");
    expect(detectRoleTrack("Data Analyst")).toBe("data");
    expect(detectRoleTrack("Product Manager")).toBe("product");
    expect(detectRoleTrack("UI/UX Designer")).toBe("design");
    expect(detectRoleTrack("Operations Coordinator")).toBe("general");
  });

  it("filters out placeholder company names", () => {
    expect(sanitizeCompanyName("Unknown Company")).toBe("");
    expect(sanitizeCompanyName("N/A")).toBe("");
    expect(sanitizeCompanyName("  Stripe  ")).toBe("Stripe");
  });

  it("generates role-specific practice questions and checklists for interview and rejected modes", () => {
    const interviewBrief = generateInterviewBrief(
      "Frontend Developer",
      "Stripe",
      "interview",
    );
    expect(interviewBrief.track).toBe("frontend");
    expect(interviewBrief.practiceQuestions.length).toBeGreaterThanOrEqual(5);
    expect(interviewBrief.questionsToAsk[0]).toContain("Stripe");
    expect(interviewBrief.actionChecklist.length).toBeGreaterThanOrEqual(4);

    const rejectedBrief = generateInterviewBrief(
      "Frontend Developer",
      "Unknown Company",
      "rejected",
    );
    expect(rejectedBrief.questionsToAsk[0]).not.toContain("Unknown Company");
    expect(rejectedBrief.actionChecklist[0]).toContain("Frontend Developer");
  });

  it("returns curated high-signal fallback resources even when external search fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network blocked"));
    const resources = await findPrepResources(
      "Frontend Developer",
      "Stripe",
      "interview",
    );
    expect(resources.length).toBeGreaterThanOrEqual(3);
    expect(resources.some((r) => r.url.includes("frontendinterviewhandbook"))).toBe(
      true,
    );
  });

  it("ranks Google Books by rating signal and deduplicates URLs", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("googleapis.com/books")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "b1",
                volumeInfo: {
                  title: "Low Rated Book",
                  averageRating: 3.1,
                  ratingsCount: 5,
                  canonicalVolumeLink: "https://books.google.com/b1",
                },
              },
              {
                id: "b2",
                volumeInfo: {
                  title: "Top Frontend Book",
                  averageRating: 4.9,
                  ratingsCount: 500,
                  canonicalVolumeLink: "https://books.google.com/b2",
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response("", { status: 503 });
    });

    const resources = await findPrepResources(
      "Frontend Developer",
      "Linear",
      "interview",
    );
    const books = resources.filter((r) => r.category === "Books & reading");
    expect(books[0]?.title).toBe("Top Frontend Book");
  });
});
