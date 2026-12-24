export type ApplicationStatus = "applied" | "interview" | "offer" | "rejected";

export interface ParsedJobEmail {
  isJobEmail: boolean;
  confidence: "high" | "medium" | "low";
  reason: string;
  companyName: string;
  jobRole: string;
  status: ApplicationStatus;
}

const KNOWN_ATS_DOMAINS = [
  "greenhouse.io",
  "greenhouse-mail.io",
  "lever.co",
  "hire.lever.co",
  "ashbyhq.com",
  "myworkdayjobs.com",
  "workday.com",
  "icims.com",
  "smartrecruiters.com",
  "bamboohr.com",
  "jobvite.com",
  "recruitee.com",
  "breezy.hr",
  "jazzhr.com",
  "taleo.net",
  "rippling.com",
  "wellfound.com",
  "angel.co",
  "workablemail.com",
  "workable.com",
  "pinpointhq.com",
  "personio.de",
  "personio.com",
  "dover.com",
  "gem.com",
  "hackerrank.com",
  "codility.com",
  "codesignal.com",
  "karat.com",
];

const RECRUITING_SENDER_PREFIX =
  /^(recruiting|recruit|careers|career|talent|jobs|hiring|hr|people|staffing|no-?reply-?careers|talentacquisition)@/i;

// Strong non-job patterns (receipts, OTPs, shipping, banking, newsletters, social)
const NON_JOB_STRONG_PATTERNS: RegExp[] = [
  /\b(your order #|order confirmation|shipment has shipped|tracking number|out for delivery|delivered your package|receipt for your payment|invoice #|payment received|billing statement|credit card statement|bank alert|wire transfer|direct deposit)\b/i,
  /\b(one-time passcode|verification code is|your otp|2fa code|two-factor|reset your password|password reset|suspicious sign-in|new sign-in to your|confirm your email address)\b/i,
  /\b(unsubscribe from this newsletter|weekly digest|daily digest|flash sale|% off your order|promo code|black friday|cyber monday|limited time discount|cart is waiting)\b/i,
  /\b(liked your post|commented on your photo|started following you|new follower|friend request|tagged you in)\b/i,
];

const JOB_CONTEXT_PATTERNS: RegExp[] = [
  /\b(job application|your application|application (?:received|submitted|confirmation|status|update)|thank you for applying|thanks for applying|applied (?:to|for)|candidate|hiring team|talent team|recruiting team|recruiter|hiring manager)\b/i,
  /\b(interview|phone screen|screening call|technical screen|coding (?:challenge|test|assessment)|take-home (?:assignment|project)|panel interview|final round|onsite interview)\b/i,
  /\b(offer letter|employment offer|formal offer|pleased to offer|thrilled to offer|delighted to offer|extend an offer|compensation package)\b/i,
  /\b(pursuing other candidates|moving forward with other|decided not to move forward|will not be moving forward|won't be moving forward|unable to move forward|position has been filled|role has been filled|keep your (?:resume|profile|cv) on file|regret to inform)\b/i,
];

// Order matters: Offer > Rejected > Interview > Applied
const stagePatterns: ReadonlyArray<[ApplicationStatus, RegExp[]]> = [
  [
    "offer",
    [
      /\b(offer letter|formal offer|employment offer|pleased to offer|thrilled to offer|delighted to offer|excited to offer|extend(?:ing)? (?:you )?an offer|congratulations on your offer|official offer|compensation package)\b/i,
    ],
  ],
  [
    "rejected",
    [
      /\b(regret to inform|unfortunately|not selected|not chosen|pursuing other candidates|moving forward with other|proceeding with other|chosen to proceed with other|other candidates whose|other applicants whose)\b/i,
      /\b(decided not to move forward|not moving forward|won['’]t be moving forward|will not be moving forward|unable to move forward|cannot move forward|not advancing|will not be advancing|decided to pass|not a (?:match|fit) at this time)\b/i,
      /\b(position has been filled|role has been filled|filled the (?:position|role)|closed this (?:position|role)|no longer hiring for)\b/i,
      /\b(keep your (?:resume|profile|application|cv) on file|best of luck in your (?:job )?search|wish you (?:all )?the best in your (?:future|job|career)|we (?:are|were) unable to offer you)\b/i,
      /thank you for your interest[\s\S]{0,120}\b(however|unfortunately|other|unable|not)\b/i,
    ],
  ],
  [
    "interview",
    [
      /\b(interview(?:ing)?|invitation to (?:chat|interview|speak)|invite you to (?:an? )?(?:interview|call|chat)|phone screen|screening call|technical screen|hiring manager (?:call|chat|interview)|recruiter (?:call|screen))\b/i,
      /\b(coding (?:test|challenge|assessment)|technical assessment|assessment link|take-home (?:assignment|challenge|project)|hackerrank|codility|codesignal|karat)\b/i,
      /\b(schedule (?:time|a call|your interview|an interview)|availability (?:to|for a) (?:chat|call|speak|interview)|next (?:round|stage|step) in (?:our|the) (?:interview|hiring)|meet the team|panel interview|final round|onsite)\b/i,
    ],
  ],
  [
    "applied",
    [
      /\b(application received|thank you for applying|thanks for applying|received your application|application submitted|successfully applied|application confirmation|we have your application|thanks for your interest in joining|your application (?:to|for|at))\b/i,
    ],
  ],
];

const companyPatterns = [
  /\b(?:interview|application|opportunity|role|position|offer|career|joining)\s+(?:at|with|from|to)\s+([A-Z][\w&.' -]{1,48}?)(?=[.!?,\n\u2013\u2014|]|\s+(?:for|as|regarding|about|role|position|team|careers)\b|$)/i,
  /\b(?:at|with|from|joining)\s+([A-Z][\w&.' -]{1,48}?)(?=[.!?,\n\u2013\u2014|]|\s+(?:for|as|regarding|about|role|position|team|careers)\b|$)/i,
  /\b([A-Z][\w&.' -]{1,36})\s+(?:team|careers|recruiting|talent|hiring)\b/i,
];

const rolePatterns = [
  /\b(?:role|position)\s+of\s+([A-Z][\w+.#/& -]{2,70}?)(?=\s+(?:at|with|for|from|starting|beginning|on|in)\b|[.,;!?\n]|$)/,
  /\b(?:role|position|job title)\s*[:\-]\s*([A-Z][\w+.#/& -]{2,70}?)(?=[.,;!?\n]|$)/i,
  /\b(?:for|as)\s+(?:the\s+)?([A-Z][\w+.#/& -]{2,70}?)(?=\s+(?:at|with|for|from|starting|beginning|on|in)\b|[.,;!?\n]|$)/,
];

const ignoredRoles =
  /^(your\s+(?:interest|application|time|consideration)|applying|a\s+(?:screening\s+)?call|you\b|our\b|the\b|this\s+(?:role|position)|future\s+opportunities)/i;

const GENERIC_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
  "google.com",
  "resend.app",
  "resend.dev",
  ...KNOWN_ATS_DOMAINS,
]);

function companyFromSender(sender?: string): string | null {
  if (!sender) return null;
  const match = sender.toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,})/);
  if (!match) return null;
  const host = match[1].replace(/^(mail|careers|jobs|recruiting|talent|notify|mg)\./i, "");
  if (GENERIC_EMAIL_DOMAINS.has(host)) return null;
  const base = host.split(".")[0];
  if (!base || base.length < 2) return null;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function isKnownAtsOrRecruiter(sender?: string): boolean {
  if (!sender) return false;
  const clean = sender.trim().toLowerCase();
  if (RECRUITING_SENDER_PREFIX.test(clean)) return true;
  const domain = clean.split("@")[1] ?? "";
  return KNOWN_ATS_DOMAINS.some(
    (ats) => domain === ats || domain.endsWith(`.${ats}`),
  );
}

export function parseJobEmail(
  subject: string,
  body: string,
  sender = "",
): ParsedJobEmail {
  const cleanSubject = (subject ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const cleanBody = (body ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\r?\n+/g, "\n")
    .trim();
  const combined = [cleanSubject, cleanBody].filter(Boolean).join("\n");

  const hasNonJobNoise = NON_JOB_STRONG_PATTERNS.some((p) => p.test(combined));
  const jobContextMatches = JOB_CONTEXT_PATTERNS.filter((p) =>
    p.test(combined),
  ).length;
  const recruiterSender = isKnownAtsOrRecruiter(sender);

  let matchedStatus: ApplicationStatus | null = null;
  for (const [stage, patterns] of stagePatterns) {
    if (patterns.some((pattern) => pattern.test(combined))) {
      matchedStatus = stage;
      break;
    }
  }

  let isJobEmail = false;
  let confidence: "high" | "medium" | "low" = "low";
  let reason = "No recruiting or application signals detected.";

  if (hasNonJobNoise && jobContextMatches === 0 && !recruiterSender) {
    isJobEmail = false;
    confidence = "high";
    reason = "Filtered out non-job email (receipt, security code, newsletter, or social notification).";
  } else if (recruiterSender && (matchedStatus !== null || jobContextMatches >= 1)) {
    isJobEmail = true;
    confidence = "high";
    reason = "Matched known recruiting/ATS sender and job stage language.";
  } else if (matchedStatus !== null && jobContextMatches >= 1 && !hasNonJobNoise) {
    isJobEmail = true;
    confidence = jobContextMatches >= 2 ? "high" : "medium";
    reason = `Matched job application context (${matchedStatus}).`;
  } else if (recruiterSender && !hasNonJobNoise) {
    isJobEmail = true;
    confidence = "medium";
    reason = "Matched known recruiting/ATS sender.";
  } else if (matchedStatus !== null && !hasNonJobNoise) {
    isJobEmail = true;
    confidence = "medium";
    reason = `Matched explicit ${matchedStatus} email phrasing.`;
  }

  const status: ApplicationStatus = matchedStatus ?? "applied";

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
      const candidate = match?.[1]
        ?.trim()
        .replace(/\s+(?:team|careers|recruiting|talent|hiring)$/i, "")
        .replace(/[.' -]+$/, "");
      if (
        candidate &&
        candidate.length > 1 &&
        !/^(our|the|your|a|an|this|that)$/i.test(candidate)
      ) {
        companyName = candidate;
        break;
      }
    }
    if (companyName !== "Unknown Company") break;
  }

  if (companyName === "Unknown Company") {
    const inferred = companyFromSender(sender);
    if (inferred) companyName = inferred;
  }

  return {
    isJobEmail,
    confidence,
    reason,
    companyName,
    jobRole,
    status,
  };
}
