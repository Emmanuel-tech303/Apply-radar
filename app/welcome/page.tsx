"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowRight, BriefcaseBusiness, Play } from "lucide-react";
import { QuickAddModal } from "@/app/dashboard/quick-add-modal";
import { QuickAddTrigger } from "@/app/dashboard/quick-add-trigger";
import {
  EmailForwardIcon,
  FollowupPulseIcon,
  InterviewGuideIcon,
  RadarLogoIcon,
} from "@/components/custom-icons";
import { EmailSetupModalPlayer } from "@/components/email-setup-modal-player";

const steps = [
  {
    icon: BriefcaseBusiness,
    title: "Add or forward applications",
    body: "Log a role in seconds, or forward job emails to your personal Apply Radar address.",
  },
  {
    icon: FollowupPulseIcon,
    title: "Keep every thread moving",
    body: "Your tracker groups roles by stage and schedules a 14-day follow-up reminder automatically.",
  },
  {
    icon: InterviewGuideIcon,
    title: "Prepare with tailored briefs",
    body: "Get role-specific interview questions, checklists, and curated resources when you need them.",
  },
];

export default function WelcomePage() {
  const { data: session } = useSession();
  const [showVideo, setShowVideo] = useState(false);
  const handleCloseVideo = useCallback(() => setShowVideo(false), []);
  const name = session?.user?.name?.split(/\s+/)[0] ?? "";

  return (
    <main className="auth-page welcome-page">
      <Link href="/dashboard" className="brand auth-brand">
        <span className="brand-mark">
          <RadarLogoIcon size={20} />
        </span>
        <span>
          apply<span className="brand-light">radar</span>
        </span>
      </Link>
      <section className="welcome-card welcome-card-wide">
        <div className="auth-eyebrow">
          <span className="live-dot" /> YOUR JOB SEARCH, IN FOCUS
        </div>
        <h1>{name ? `Welcome, ${name}.` : "Welcome to Apply Radar."}</h1>
        <p>Here’s how to get started—take it one step at a time.</p>

        <div className="welcome-steps">
          {steps.map((step, index) => (
            <article className="welcome-step" key={step.title}>
              <span className="welcome-step-number">0{index + 1}</span>
              <span className="welcome-step-icon">
                <step.icon size={17} />
              </span>
              <div>
                <h2>{step.title}</h2>
                <p>{step.body}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="welcome-explainer-bar">
          <div>
            <strong>Want to see where to click in Gmail?</strong>
            <span>Open our optional narrated step-by-step video walkthrough.</span>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowVideo(true)}
          >
            <Play size={14} /> Watch explainer
          </button>
        </div>

        <EmailSetupModalPlayer open={showVideo} onClose={handleCloseVideo} />

        <div className="welcome-actions">
          <QuickAddTrigger className="primary-button">
            Add your first application <ArrowRight size={15} />
          </QuickAddTrigger>
          <Link
            className="secondary-button welcome-connect-btn"
            href="/dashboard/settings#forwarding"
          >
            <EmailForwardIcon size={15} /> Connect email
          </Link>
          <Link className="welcome-secondary" href="/dashboard">
            Go to the dashboard
          </Link>
        </div>
      </section>
      <div className="auth-bottom">
        © 2026 Aemmanuel <span>·</span> Your search, at your pace.
      </div>
      <QuickAddModal />
    </main>
  );
}
