export type ApplicationStatus = "applied" | "interview" | "offer" | "rejected";

export interface ParsedJobEmail {
  companyName: string;
  jobRole: string;
  status: ApplicationStatus;
}

const stagePatterns: ReadonlyArray<[ApplicationStatus, RegExp]> = [
  ["interview", /(interview|invitation to chat|screening call|assessment link|coding test|schedule time|talk with our team)/i],
  ["rejected", /(regret to inform|thank you for your interest|pursuing other candidates|not selected|unfortunately|decided not to move forward)/i],
  ["offer", /(offer letter|pleased to offer|congratulations|employment offer)/i],
  ["applied", /(application received|thank you for applying|received your application|application submitted)/i],
];

const companyPatterns = [
  /\b(?:interview|application|opportunity|role|position|offer)\s+(?:at|with|from)\s+([A-Z][\w&.' -]{1,48}?)(?=[.!?,\n\u2013\u2014|]|\s+(?:for|as|regarding|about|role|position)\b|$)/i,
  /\b(?:at|with|from|joining)\s+([A-Z][\w&.' -]{1,48}?)(?=[.!?,\n\u2013\u2014|]|\s+(?:for|as|regarding|about|role|position)\b|$)/i,
  /\b([A-Z][\w&.' -]{1,36})\s+(?:team|careers|recruiting)\b/i,
];

const rolePatterns = [
  /\b(?:role|position)\s+of\s+([A-Z][\w+.#/& -]{2,70}?)(?=\s+(?:at|with|for|from|starting|beginning|on|in)\b|[.,;!?\n]|$)/,
  /\b(?:role|position|job title)\s*[:\-]\s*([A-Z][\w+.#/& -]{2,70}?)(?=[.,;!?\n]|$)/i,
  /\b(?:for|as)\s+(?:the\s+)?([A-Z][\w+.#/& -]{2,70}?)(?=\s+(?:at|with|for|from|starting|beginning|on|in)\b|[.,;!?\n]|$)/,
];

const ignoredRoles = /^(your\s+(?:interest|application|time)|applying|a\s+screening\s+call|you\b|our\b|the\b)/i;

export function parseJobEmail(subject: string, body: string): ParsedJobEmail {
  const cleanSubject = (subject ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const cleanBody = (body ?? "").replace(/<[^>]*>/g, " ").replace(/[ \t]+/g, " ").replace(/\r?\n+/g, "\n").trim();
  const combined = [cleanSubject, cleanBody].filter(Boolean).join("\n");
  const status = stagePatterns.find(([, pattern]) => pattern.test(combined))?.[0] ?? "applied";

  let jobRole = "General application";
  for (const pattern of rolePatterns) {
    const match = cleanSubject.match(pattern) ?? cleanBody.match(pattern);
    const candidate = match?.[1]?.trim().replace(/\s+/g, " ");
    if (candidate && !ignoredRoles.test(candidate)) {
      jobRole = candidate;
      break;
    }
  }

  let companyName = "Unknown Company";
  for (const text of [cleanSubject, cleanBody]) {
    if (!text) continue;
    for (const pattern of companyPatterns) {
      const match = text.match(pattern);
      const candidate = match?.[1]?.trim().replace(/\s+(?:team|careers)$/i, "").replace(/[.' -]+$/, "");
      if (candidate && candidate.length > 1 && !/^(our|the|your|a|an)$/i.test(candidate)) {
        companyName = candidate;
        break;
      }
    }
    if (companyName !== "Unknown Company") break;
  }
  return { companyName, jobRole, status };
}
