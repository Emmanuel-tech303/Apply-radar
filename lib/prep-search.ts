export type PrepStatus = "interview" | "rejected";

export type RoleTrack =
  | "frontend"
  | "backend"
  | "fullstack"
  | "data"
  | "design"
  | "product"
  | "devops"
  | "mobile"
  | "qa"
  | "security"
  | "marketing"
  | "sales"
  | "general";

export type PrepResource = {
  title: string;
  url: string;
  description: string;
  source: string;
  category: string;
  rating?: number;
  ratingCount?: number;
  viewCount?: number;
  rankReason?: string;
};

export type InterviewBrief = {
  track: RoleTrack;
  trackLabel: string;
  focusSummary: string;
  practiceQuestions: string[];
  questionsToAsk: string[];
  actionChecklist: string[];
};

type SearchSpec = { category: string; query: string; youtube?: boolean };
type GoogleBook = {
  id?: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    description?: string;
    averageRating?: number;
    ratingsCount?: number;
    canonicalVolumeLink?: string;
    infoLink?: string;
  };
};
type YouTubeSearchItem = {
  id?: { videoId?: string };
  snippet?: { title?: string; description?: string; channelTitle?: string };
};
type YouTubeVideo = {
  id: string;
  snippet?: { title?: string; description?: string; channelTitle?: string };
  statistics?: { viewCount?: string };
};

const PLACEHOLDER_COMPANY_RE = /^(unknown(\s+company)?|n\/a|none|tbd|-+)$/i;

export function sanitizeCompanyName(company = ""): string {
  const clean = company.trim();
  if (!clean || PLACEHOLDER_COMPANY_RE.test(clean)) return "";
  return clean;
}

export function detectRoleTrack(role: string): RoleTrack {
  const r = role.toLowerCase();
  if (/(front[\s-]?end|react|next\.?js|vue|angular|ui developer|web developer|css)/i.test(r)) return "frontend";
  if (/(full[\s-]?stack|software engineer|software developer|swe\b)/i.test(r)) return "fullstack";
  if (/(back[\s-]?end|node\.?js|golang|rust|java\b|python developer|api engineer|distributed)/i.test(r)) return "backend";
  if (/(data\s+(scientist|analyst|engineer)|machine learning|ml\b|ai engineer|analytics|bi\b)/i.test(r)) return "data";
  if (/(ux|ui\/ux|product design|visual design|graphic design|figma|designer)/i.test(r)) return "design";
  if (/(product manager|product owner|\bpm\b|program manager|project manager|scrum)/i.test(r)) return "product";
  if (/(devops|sre|site reliability|cloud engineer|infrastructure|platform engineer|kubernetes)/i.test(r)) return "devops";
  if (/(ios|android|mobile|react native|flutter|swift|kotlin)/i.test(r)) return "mobile";
  if (/(qa\b|quality assurance|test engineer|sdet|automation tester)/i.test(r)) return "qa";
  if (/(security|cyber|appsec|infosec|soc analyst|penetration)/i.test(r)) return "security";
  if (/(marketing|growth|seo|content|brand|social media|copywriter)/i.test(r)) return "marketing";
  if (/(sales|account executive|\bae\b|\bsdr\b|\bbdr\b|business development|customer success)/i.test(r)) return "sales";
  return "general";
}

const TRACK_CONFIG: Record<
  RoleTrack,
  {
    label: string;
    interviewSummary: string;
    rejectedSummary: string;
    questions: string[];
    fallbackResources: Array<{ title: string; url: string; description: string; source: string; category: string }>;
  }
> = {
  frontend: {
    label: "Frontend Engineering",
    interviewSummary: "Expect live UI component building, state/rendering performance debugging, accessibility, and web fundamentals.",
    rejectedSummary: "Audit your portfolio projects for live polish, Core Web Vitals, TypeScript rigor, and clear architecture tradeoffs.",
    questions: [
      "Walk through how you structure state, data fetching, and error boundaries in a complex React/Next.js view.",
      "How do you diagnose and fix unnecessary re-renders, layout shift (CLS), or slow initial page loads?",
      "Explain how you make custom interactive components (modals, dropdowns, tabs) keyboard- and screen-reader accessible.",
      "Tell me about a tricky UI bug across browsers or devices—how did you isolate the root cause?",
      "Describe a time you pushed back on a design or product spec because of UX or technical tradeoffs.",
    ],
    fallbackResources: [
      {
        title: "Front End Interview Handbook",
        url: "https://www.frontendinterviewhandbook.com/",
        description: "Comprehensive open-source guide covering JavaScript, HTML/CSS, React, UI coding challenges, and frontend system design.",
        source: "frontendinterviewhandbook.com",
        category: "Practice & role guides",
      },
      {
        title: "Frontend Developer Roadmap",
        url: "https://roadmap.sh/frontend",
        description: "Interactive skill tree to identify gaps in browser internals, accessibility, TypeScript, testing, and performance.",
        source: "roadmap.sh",
        category: "Practice & role guides",
      },
    ],
  },
  backend: {
    label: "Backend & Systems",
    interviewSummary: "Focus on API design, database indexing/transactions, concurrency, failure modes, and clean modular code.",
    rejectedSummary: "Strengthen system-design articulation, SQL query profiling, and measurable latency/reliability impact on your resume.",
    questions: [
      "How would you design an idempotent webhook or payment endpoint that safely handles retries and duplicate events?",
      "Walk through how you debug a slow SQL query and decide between indexing, denormalization, or caching.",
      "What tradeoffs do you consider between synchronous REST/RPC calls and asynchronous queues/workers?",
      "Tell me about a production incident or outage you helped resolve—what changed afterward?",
      "How do you structure authentication, authorization, and rate limiting for a multi-tenant API?",
    ],
    fallbackResources: [
      {
        title: "The System Design Primer",
        url: "https://github.com/donnemartin/system-design-primer",
        description: "Battle-tested guide to designing scalable APIs, databases, caches, queues, and distributed systems.",
        source: "github.com",
        category: "Practice & role guides",
      },
      {
        title: "Backend Developer Roadmap",
        url: "https://roadmap.sh/backend",
        description: "Structured checklist covering relational DBs, caching, security, observability, and API architecture.",
        source: "roadmap.sh",
        category: "Practice & role guides",
      },
    ],
  },
  fullstack: {
    label: "Full-Stack / Software Engineering",
    interviewSummary: "Prepare for end-to-end feature design, practical coding & debugging, data modeling, and clear tradeoff reasoning.",
    rejectedSummary: "Sharpen algorithmic fluency, end-to-end architecture storytelling, and quantified outcomes on shipped features.",
    questions: [
      "Design an end-to-end feature from database schema and API contract to frontend state and error handling.",
      "Walk through the most technically challenging system or feature you built and what you would redesign today.",
      "How do you decide what logic belongs on the client, in API routes, or inside database constraints/triggers?",
      "Tell me about a time you had to ship under tight constraints while keeping code maintainable and tested.",
      "How do you debug an issue that spans frontend UI, network requests, and backend database queries?",
    ],
    fallbackResources: [
      {
        title: "Tech Interview Handbook",
        url: "https://www.techinterviewhandbook.org/",
        description: "Curated algorithms, behavioral STAR templates, resume checklist, and end-to-end coding interview preparation.",
        source: "techinterviewhandbook.org",
        category: "Practice & role guides",
      },
      {
        title: "NeetCode 150 Practice Roadmap",
        url: "https://neetcode.io/roadmap",
        description: "Pattern-based coding interview practice organized by data structure and algorithm category.",
        source: "neetcode.io",
        category: "Practice & role guides",
      },
    ],
  },
  data: {
    label: "Data & Analytics",
    interviewSummary: "Expect SQL window functions, metric definition/experimentation, data cleaning edge cases, and business storytelling.",
    rejectedSummary: "Pair technical SQL/Python depth with clear business decisions—show how your analysis changed a real metric.",
    questions: [
      "Write or explain how you would compute 7-day retention or cohort conversion using SQL window functions.",
      "A core business metric dropped 15% overnight—walk through your step-by-step investigation.",
      "How do you design an A/B test, pick a guard-rail metric, and handle sample-ratio mismatch or novelty effects?",
      "Tell me about a messy dataset where data quality assumptions were wrong—how did you catch and fix it?",
      "Describe a time you persuaded a non-technical stakeholder to change direction using data.",
    ],
    fallbackResources: [
      {
        title: "DataLemur SQL & Data Interview Questions",
        url: "https://datalemur.com/questions",
        description: "Real SQL, statistics, and product-analytics interview problems with step-by-step explanations.",
        source: "datalemur.com",
        category: "Practice & role guides",
      },
    ],
  },
  design: {
    label: "Product & UX Design",
    interviewSummary: "Prepare a tight 2-project portfolio walkthrough emphasizing problem framing, iteration, constraints, and measurable outcomes.",
    rejectedSummary: "Tighten your case studies: lead with the user problem and impact in 30 seconds before showing wireframes.",
    questions: [
      "Walk through one portfolio project where research invalidated your initial design direction.",
      "How do you balance craft and usability when engineering time or legacy constraints are tight?",
      "How do you measure whether a redesigned flow actually improved the user experience?",
      "Describe a disagreement with a PM or engineer about a UX decision and how you resolved it.",
      "How do you design for empty states, edge cases, mobile viewports, and accessibility from the start?",
    ],
    fallbackResources: [
      {
        title: "Nielsen Norman Group — UX Career & Portfolio Guides",
        url: "https://www.nngroup.com/topic/ux-career/",
        description: "Evidence-based guidance on UX case studies, portfolio critiques, and design interviews.",
        source: "nngroup.com",
        category: "Practice & role guides",
      },
    ],
  },
  product: {
    label: "Product Management",
    interviewSummary: "Focus on structured product sense, prioritization frameworks, metric tradeoffs, and cross-functional execution stories.",
    rejectedSummary: "Practice crisp 2-minute answers that connect user pain points directly to business metrics and ruthless prioritization.",
    questions: [
      "How would you prioritize three competing roadmap bets with limited engineering capacity?",
      "Pick a product you use daily—what is its north-star metric, and what one feature would you build next?",
      "Tell me about a launch that missed its target metric—how did you diagnose why and respond?",
      "Describe how you align engineering, design, and leadership when stakeholders disagree on scope.",
      "How do you validate a risky product hypothesis before committing a full sprint?",
    ],
    fallbackResources: [
      {
        title: "Exponent PM Interview Prep Guides",
        url: "https://www.tryexponent.com/guides/pm",
        description: "Structured frameworks for product sense, execution, metrics, and strategy interviews.",
        source: "tryexponent.com",
        category: "Practice & role guides",
      },
    ],
  },
  devops: {
    label: "DevOps & Cloud Infrastructure",
    interviewSummary: "Expect Linux/networking troubleshooting, CI/CD reliability, IaC security, and incident response walkthroughs.",
    rejectedSummary: "Highlight measurable reliability gains (MTTR, deploy frequency, cost reduction) and hands-on IaC repositories.",
    questions: [
      "A production service is returning intermittent 502s after a deploy—walk through your live triage.",
      "How do you design zero-downtime deployments, rollbacks, and secrets management in CI/CD?",
      "Explain how you balance observability depth (logs, metrics, traces) against storage cost.",
      "Describe a time you automated away a recurring operational bottleneck or manual toil.",
      "How do you enforce least-privilege IAM and network isolation across cloud environments?",
    ],
    fallbackResources: [
      {
        title: "DevOps Roadmap & Guides",
        url: "https://roadmap.sh/devops",
        description: "Practical breakdown of CI/CD, containers, Terraform, networking, and observability concepts.",
        source: "roadmap.sh",
        category: "Practice & role guides",
      },
    ],
  },
  mobile: {
    label: "Mobile Engineering",
    interviewSummary: "Prepare for lifecycle/memory management, offline caching, smooth 60fps UI, and native/cross-platform architecture.",
    rejectedSummary: "Showcase shipped apps or open-source demos with smooth animations, offline handling, and automated UI tests.",
    questions: [
      "How do you handle offline state, optimistic updates, and background sync reliably on flaky mobile networks?",
      "Walk through diagnosing dropped frames, memory leaks, or slow cold-start times.",
      "How do you structure navigation, deep linking, and push notification handling?",
      "Tell me about a tricky OS-version or device-specific crash you tracked down.",
      "How do you manage app store releases, feature flags, and crash monitoring?",
    ],
    fallbackResources: [
      {
        title: "Mobile Engineering Roadmaps",
        url: "https://roadmap.sh/react-native",
        description: "Core mobile architecture, performance profiling, state, and release-engineering checklist.",
        source: "roadmap.sh",
        category: "Practice & role guides",
      },
    ],
  },
  qa: {
    label: "QA & Test Engineering",
    interviewSummary: "Focus on risk-based test strategy, deterministic end-to-end automation, bug triage, and CI quality gates.",
    rejectedSummary: "Demonstrate maintainable test suites (Playwright/Vitest) that catch high-impact regressions without flakiness.",
    questions: [
      "How do you design a test pyramid for a web app so CI stays fast and non-flaky?",
      "Walk through the edge cases you would test on an email-forwarding or checkout workflow.",
      "How do you investigate and permanently fix a flaky end-to-end test?",
      "Tell me about a critical bug you caught right before release and how you communicated its impact.",
      "When should you automate a test case versus leaving it as exploratory manual testing?",
    ],
    fallbackResources: [
      {
        title: "QA Engineer Roadmap",
        url: "https://roadmap.sh/qa",
        description: "Structured guide to test strategy, API testing, Playwright/Cypress automation, and CI integration.",
        source: "roadmap.sh",
        category: "Practice & role guides",
      },
    ],
  },
  security: {
    label: "Security Engineering",
    interviewSummary: "Prepare for threat modeling, OWASP Top 10 mitigations, auth/session flaws, and practical incident triage.",
    rejectedSummary: "Emphasize real vulnerability writeups, secure-by-default engineering fixes, and clear risk communication.",
    questions: [
      "Threat-model a webhook endpoint and a multi-tenant web app—what are the top 5 attack vectors?",
      "How do you prevent SSRF, CSRF, XSS, and broken object-level authorization (IDOR) systematically?",
      "Walk through triaging a suspicious credential leak or anomalous API spike.",
      "Tell me about a time you helped engineers ship a secure fix without blocking a launch.",
      "How do you verify webhook signatures and prevent replay attacks?",
    ],
    fallbackResources: [
      {
        title: "OWASP Cheat Sheet Series",
        url: "https://cheatsheetseries.owasp.org/",
        description: "Authoritative engineering checklists for authentication, API security, XSS/CSRF prevention, and threat modeling.",
        source: "cheatsheetseries.owasp.org",
        category: "Practice & role guides",
      },
    ],
  },
  marketing: {
    label: "Marketing & Growth",
    interviewSummary: "Prepare campaign post-mortems with clear attribution, funnel conversion numbers, and audience positioning.",
    rejectedSummary: "Lead every resume bullet with conversion, CAC/LTV, pipeline, or organic growth numbers rather than tasks.",
    questions: [
      "Walk through a campaign you owned from hypothesis to launch—what metric moved and why?",
      "How would you design a zero-budget launch plan for an open-source developer product?",
      "How do you diagnose whether a drop in sign-ups is a traffic problem or a landing-page conversion problem?",
      "Tell me about an experiment that failed and what insight it unlocked next.",
      "How do you partner with product and sales to refine positioning?",
    ],
    fallbackResources: [
      {
        title: "HubSpot Marketing Interview Questions & Frameworks",
        url: "https://blog.hubspot.com/marketing/marketing-interview-questions",
        description: "Practical examples of growth, funnel, attribution, and positioning interview questions.",
        source: "blog.hubspot.com",
        category: "Practice & role guides",
      },
    ],
  },
  sales: {
    label: "Sales & Customer Success",
    interviewSummary: "Focus on discovery questioning, objection handling, pipeline discipline, and quota/retention proof points.",
    rejectedSummary: "Quantify quota attainment, deal size, win rate, and practice concise mock discovery calls.",
    questions: [
      "Walk me through your discovery process on a first call with a skeptical prospect.",
      "How do you handle the objection: 'We don't have budget right now' or 'We already use a competitor'?",
      "Tell me about a complex deal you won—and one you lost—and what you learned.",
      "How do you prioritize your weekly pipeline between new outreach and late-stage deals?",
      "Describe how you onboard or rescue an at-risk customer to protect renewal.",
    ],
    fallbackResources: [
      {
        title: "HubSpot Sales Interview Preparation Guide",
        url: "https://blog.hubspot.com/sales/sales-interview-questions",
        description: "Common discovery, objection-handling, and closing interview prompts with answer frameworks.",
        source: "blog.hubspot.com",
        category: "Practice & role guides",
      },
    ],
  },
  general: {
    label: "Role Interview Prep",
    interviewSummary: "Anchor every answer in concrete STAR stories (Situation, Task, Action, Result) with measurable outcomes.",
    rejectedSummary: "Review which stage ended the process, tighten your resume to match job keywords, and practice crisp stories.",
    questions: [
      "Walk me through your background and what specifically drew you to this role.",
      "Tell me about a project you are most proud of—what was your exact contribution and measurable result?",
      "Describe a time you faced an unexpected obstacle or tight deadline and how you adapted.",
      "Tell me about a disagreement with a teammate or manager and how you worked toward a resolution.",
      "What is a skill or mistake you improved significantly over the past year?",
    ],
    fallbackResources: [
      {
        title: "STAR Method Behavioral Interview Guide",
        url: "https://www.themuse.com/advice/star-interview-method",
        description: "Step-by-step framework for turning your real experience into clear, memorable interview answers.",
        source: "themuse.com",
        category: "Practice & role guides",
      },
    ],
  },
};

export function generateInterviewBrief(
  role: string,
  company = "",
  status: PrepStatus = "interview",
): InterviewBrief {
  const cleanRole = role.trim() || "this role";
  const cleanCompany = sanitizeCompanyName(company);
  const track = detectRoleTrack(cleanRole);
  const config = TRACK_CONFIG[track];
  const companySuffix = cleanCompany ? ` at ${cleanCompany}` : "";

  const questionsToAsk = cleanCompany
    ? [
        `What does a great first 90 days look like for a ${cleanRole} joining ${cleanCompany}?`,
        `What is the biggest bottleneck or priority the team at ${cleanCompany} is focused on this quarter?`,
        `How does the team collaborate across functions and measure success for this role?`,
      ]
    : [
        `What does a great first 90 days look like for someone stepping into this ${cleanRole} role?`,
        `What is the biggest challenge the team is trying to solve over the next two quarters?`,
        `How do you give feedback and support growth for people in this position?`,
      ];

  const actionChecklist =
    status === "rejected"
      ? [
          `Note the exact stage where the ${cleanRole}${companySuffix} process ended (resume screen, recruiter call, technical, or final).`,
          "Send a short, gracious reply thanking the interviewer and asking for one specific area to strengthen.",
          "Pick 1 gap from the interview and turn it into a 1-week focused practice sprint or portfolio upgrade.",
          "Refine 3 STAR stories with clearer numbers and outcomes before your next round.",
        ]
      : [
          `Research ${cleanCompany || "the company"}'s product, recent announcements, and core business model (15 min).`,
          `Map 4–5 of your past projects to the top requirements in the ${cleanRole} job description.`,
          "Rehearse your 90-second intro and 3 STAR stories out loud—keep each answer under 2 minutes.",
          "Prepare 3 thoughtful questions for the interviewer and test your mic/camera 10 minutes early.",
        ];

  return {
    track,
    trackLabel: config.label,
    focusSummary:
      status === "rejected" ? config.rejectedSummary : config.interviewSummary,
    practiceQuestions: config.questions,
    questionsToAsk,
    actionChecklist,
  };
}

function getCuratedFallbackResources(
  role: string,
  company: string,
  status: PrepStatus,
  track: RoleTrack,
): PrepResource[] {
  const cleanCompany = sanitizeCompanyName(company);
  const config = TRACK_CONFIG[track];

  if (status === "rejected") {
    return [
      {
        title: "How to Bounce Back From a Job Rejection (HBR)",
        url: "https://hbr.org/2020/02/how-to-recover-from-a-job-rejection",
        description: "Practical mindset and follow-up playbook for turning an unsuccessful interview into momentum.",
        source: "hbr.org",
        category: "Lessons from rejection",
        rankReason: "Curated career guide",
      },
      {
        title: "Tech Interview Handbook — Resume & Portfolio Checklist",
        url: "https://www.techinterviewhandbook.org/resume/",
        description: "Actionable line-by-line guide to tightening resume bullets, impact metrics, and project framing.",
        source: "techinterviewhandbook.org",
        category: "Resume & portfolio",
        rankReason: "Curated resume guide",
      },
      ...config.fallbackResources.map((item) => ({
        ...item,
        category: "Books & role learning",
        rankReason: "Curated role guide",
      })),
      {
        title: cleanCompany
          ? `${cleanCompany} Interview Experiences on Glassdoor`
          : `${role} Interview Experiences on Glassdoor`,
        url: `https://www.glassdoor.com/Interview/index.htm`,
        description: "Review real candidate interview stages, difficulty ratings, and common questions reported by applicants.",
        source: "glassdoor.com",
        category: "Interview experiences & lessons",
        rankReason: "Candidate insights",
      },
    ];
  }

  return [
    ...config.fallbackResources.map((item) => ({
      ...item,
      rankReason: "Curated role guide",
    })),
    {
      title: "STAR Method Behavioral Interview Guide",
      url: "https://www.themuse.com/advice/star-interview-method",
      description: "Structure clear, high-impact behavioral answers with Situation, Task, Action, and measurable Result.",
      source: "themuse.com",
      category: "Practice & role guides",
      rankReason: "Curated behavioral guide",
    },
    {
      title: cleanCompany
        ? `${cleanCompany} Candidate Interview Experiences`
        : "Candidate Interview Experiences & Compensation",
      url: "https://www.levels.fyi/",
      description: "Explore real interview loops, leveling expectations, and role benchmarks shared by candidates.",
      source: "levels.fyi",
      category: "Employee interview experiences",
      rankReason: "Curated candidate insights",
    },
  ];
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]*>/g, "")
    .trim();
}

function readSearchResults(
  html: string,
  category: string,
  limit = 4,
): PrepResource[] {
  const resources: PrepResource[] = [];
  const blocks =
    html.match(
      /<div[^>]*class="[^"]*result[^"]*"[\s\S]*?(?=<div[^>]*class="[^"]*result[^"]*"|$)/gi,
    ) ?? [];
  for (const block of blocks) {
    const anchor = block.match(
      /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!anchor) continue;
    try {
      const candidate = new URL(
        decodeEntities(anchor[1]),
        "https://duckduckgo.com",
      );
      const url = new URL(
        candidate.searchParams.get("uddg") ?? candidate.toString(),
      );
      if (
        !/^https?:$/.test(url.protocol) ||
        url.hostname.endsWith("duckduckgo.com")
      )
        continue;
      const snippet = block.match(
        /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      );
      resources.push({
        title: decodeEntities(anchor[2]),
        url: url.toString(),
        description: decodeEntities(
          snippet?.[1] ??
            snippet?.[2] ??
            "A relevant resource selected from the current results.",
        ),
        source: url.hostname.replace(/^www\./, ""),
        category,
        rankReason: "Relevant search match",
      });
      if (resources.length >= limit) break;
    } catch {
      /* Ignore malformed search results. */
    }
  }
  return resources;
}

async function discoverWeb(spec: SearchSpec): Promise<PrepResource[]> {
  try {
    const response = await fetch(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(spec.query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; ApplyRadar/1.0; +https://applied-radar.vercel.app)",
        },
        signal: AbortSignal.timeout(6500),
        cache: "no-store",
      },
    );
    if (!response.ok) return [];
    const found = readSearchResults(await response.text(), spec.category, 5);
    return spec.youtube
      ? found.filter(
          (item) =>
            /(^|\.)youtube\.com$/.test(new URL(item.url).hostname) &&
            new URL(item.url).pathname === "/watch",
        )
      : found;
  } catch {
    return [];
  }
}

async function searchYouTube(
  query: string,
  category: string,
  apiKey?: string,
): Promise<PrepResource[]> {
  if (!apiKey)
    return discoverWeb({
      query: `site:youtube.com/watch ${query}`,
      category,
      youtube: true,
    });
  try {
    const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
    searchUrl.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: "20",
      order: "relevance",
      q: query,
      key: apiKey,
    }).toString();
    const searchResponse = await fetch(searchUrl, {
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!searchResponse.ok)
      return discoverWeb({
        query: `site:youtube.com/watch ${query}`,
        category,
        youtube: true,
      });
    const search = (await searchResponse.json()) as {
      items?: YouTubeSearchItem[];
    };
    const ids = (search.items ?? []).flatMap((item) =>
      item.id?.videoId ? [item.id.videoId] : [],
    );
    if (!ids.length) return [];
    const detailUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
    detailUrl.search = new URLSearchParams({
      part: "snippet,statistics",
      id: ids.join(","),
      key: apiKey,
    }).toString();
    const detailsResponse = await fetch(detailUrl, {
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!detailsResponse.ok) return [];
    const details = (await detailsResponse.json()) as {
      items?: YouTubeVideo[];
    };
    return (details.items ?? [])
      .map((item) => {
        const views = Number(item.statistics?.viewCount ?? 0);
        return {
          title: decodeEntities(item.snippet?.title ?? "Video resource"),
          url: `https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`,
          description: decodeEntities(
            item.snippet?.description ??
              "Role relevant interview preparation.",
          ).slice(0, 260),
          source: item.snippet?.channelTitle ?? "YouTube",
          category,
          viewCount: views,
          rankReason: `${new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(views)} views`,
        };
      })
      .sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0))
      .slice(0, 5);
  } catch {
    return discoverWeb({
      query: `site:youtube.com/watch ${query}`,
      category,
      youtube: true,
    });
  }
}

async function searchBooks(
  query: string,
  category: string,
): Promise<PrepResource[]> {
  try {
    const url = new URL("https://www.googleapis.com/books/v1/volumes");
    url.search = new URLSearchParams({
      q: query,
      maxResults: "20",
      orderBy: "relevance",
      printType: "books",
    }).toString();
    const response = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { items?: GoogleBook[] };
    return (payload.items ?? [])
      .flatMap((book) => {
        const info = book.volumeInfo;
        if (!book.id || !info?.title) return [];
        const rating = info.averageRating;
        const ratingCount = info.ratingsCount ?? 0;
        return [
          {
            title: info.title,
            url:
              info.canonicalVolumeLink ??
              info.infoLink ??
              `https://books.google.com/books?id=${encodeURIComponent(book.id)}`,
            description: `${info.authors?.join(", ") ? `By ${info.authors.join(", ")}. ` : ""}${decodeEntities(info.description ?? "A book selected for this role and preparation stage.").slice(0, 240)}`,
            source: "Google Books",
            category,
            rating,
            ratingCount,
            rankReason: rating
              ? `${rating.toFixed(1)} / 5 · ${ratingCount.toLocaleString()} ratings`
              : "Role relevant book",
          },
        ];
      })
      .sort((a, b) => {
        const scoreA = (a.rating ?? 0) * Math.log10((a.ratingCount ?? 0) + 1);
        const scoreB = (b.rating ?? 0) * Math.log10((b.ratingCount ?? 0) + 1);
        return scoreB - scoreA;
      })
      .slice(0, 5);
  } catch {
    return [];
  }
}

export async function findPrepResources(
  role: string,
  company = "",
  status: PrepStatus = "interview",
  youtubeApiKey?: string,
): Promise<PrepResource[]> {
  const job = role.trim();
  const employer = sanitizeCompanyName(company);
  const org = employer ? ` ${employer}` : "";
  const track = detectRoleTrack(job);

  const specs: SearchSpec[] =
    status === "rejected"
      ? [
          {
            category: "Lessons from rejection",
            query: `how to learn from a job rejection career resilience what to do next`,
          },
          {
            category: "Resume & portfolio",
            query: `${job} resume portfolio examples how to improve`,
          },
          {
            category: "Books & role learning",
            query: `${job} career development best books skills`,
          },
          {
            category: "Interview experiences & lessons",
            query: `${employer || job} ${job} interview experience lessons candidate`,
          },
        ]
      : [
          {
            category: "Employee interview experiences",
            query: `${employer || job} ${job} former employee interview process experience candidate`,
          },
          {
            category: "Practice & role guides",
            query: `${job} interview questions hiring process practical guide`,
          },
        ];

  const [books, videos, ...webGroups] = await Promise.all([
    searchBooks(
      `${job} ${status === "interview" ? "interview career" : "career skills"}`,
      status === "interview" ? "Books & reading" : "Books & role learning",
    ),
    searchYouTube(
      `${job}${org} ${status === "interview" ? "job interview preparation" : "job rejection career lesson"}`,
      status === "interview" ? "YouTube videos" : "Lessons from rejection",
      youtubeApiKey,
    ),
    ...specs.map(discoverWeb),
  ]);

  const liveCollected = [books, videos, ...webGroups].flat();
  const fallbacks = getCuratedFallbackResources(job, employer, status, track);

  const deduplicated = new Map<string, PrepResource>();
  const categoryCounts = new Map<string, number>();

  for (const resource of liveCollected) {
    if (!deduplicated.has(resource.url)) {
      deduplicated.set(resource.url, resource);
      categoryCounts.set(
        resource.category,
        (categoryCounts.get(resource.category) ?? 0) + 1,
      );
    }
  }

  // Guarantee high-signal curated guides whenever live web discovery is sparse or rate-limited.
  for (const fallback of fallbacks) {
    const existingCount = categoryCounts.get(fallback.category) ?? 0;
    if (existingCount < 2 && !deduplicated.has(fallback.url)) {
      deduplicated.set(fallback.url, fallback);
      categoryCounts.set(fallback.category, existingCount + 1);
    }
  }

  return [...deduplicated.values()];
}
