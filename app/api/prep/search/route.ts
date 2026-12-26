import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  findPrepResources,
  generateInterviewBrief,
  sanitizeCompanyName,
  type PrepStatus,
} from "@/lib/prep-search";

const SearchQuery = z.string().trim().min(2).max(120);
const CompanyQuery = z.string().trim().max(80).optional().default("");

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Sign in to search preparation resources." },
      { status: 401 },
    );
  }

  const limit = checkRateLimit(`prep:${session.user.id}`, 30, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many prep searches right now. Try again in a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const params = new URL(request.url).searchParams;
  const parsedRole = SearchQuery.safeParse(params.get("role") ?? "");
  const parsedCompany = CompanyQuery.safeParse(params.get("company") ?? "");
  if (!parsedRole.success || !parsedCompany.success) {
    return NextResponse.json(
      { error: "Enter a valid job title and company." },
      { status: 400 },
    );
  }
  const status: PrepStatus =
    params.get("status") === "rejected" ? "rejected" : "interview";
  const cleanCompany = sanitizeCompanyName(parsedCompany.data);
  const brief = generateInterviewBrief(parsedRole.data, cleanCompany, status);
  const resources = await findPrepResources(
    parsedRole.data,
    cleanCompany,
    status,
    process.env.YOUTUBE_API_KEY,
  );
  return NextResponse.json({
    role: parsedRole.data,
    company: cleanCompany || null,
    status,
    brief,
    rankedBy: process.env.YOUTUBE_API_KEY
      ? "video views, book review signals, and curated role guides"
      : "search relevance, book ratings, and curated role guides",
    resources,
    message: resources.length
      ? undefined
      : "No matching resources were found right now. Try again in a moment.",
  });
}
