"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, Play, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { QuickAddModal } from "@/app/dashboard/quick-add-modal";
import { QuickAddTrigger } from "@/app/dashboard/quick-add-trigger";
import {
  EmailForwardIcon,
  FollowupPulseIcon,
  InterviewGuideIcon,
  RadarLogoIcon,
} from "@/components/custom-icons";
import { EmailSetup3DVideo } from "@/components/email-setup-3d-video";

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
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    void client.auth.getUser().then(async ({ data }) => {
      const user = data.user;
      if (!user) return;
      const fullName = user.user_metadata.full_name;
      if (typeof fullName === "string") setName(fullName.split(/\s+/)[0]);
      const profile = await client
        .from("profiles")
        .select("assigned_alias")
        .eq("id", user.id)
        .maybeSingle();
      if (profile.data?.assigned_alias) setAlias(profile.data.assigned_alias);
    });
  }, []);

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
            <strong>Want to see email forwarding in action?</strong>
            <span>Watch our optional 42-second narrated walkthrough.</span>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowVideo((open) => !open)}
            aria-expanded={showVideo}
          >
            {showVideo ? (
              <>
                <X size={14} /> Hide video
              </>
            ) : (
              <>
                <Play size={14} /> Watch explainer
              </>
            )}
          </button>
        </div>

        {showVideo && <EmailSetup3DVideo alias={alias} compact autoStart />}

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
        © 2026 Apply Radar <span>·</span> Your search, at your pace.
      </div>
      <QuickAddModal />
    </main>
  );
}
