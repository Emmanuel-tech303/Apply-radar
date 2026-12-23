import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import {
  EmailForwardIcon,
  FollowupPulseIcon,
  InterviewGuideIcon,
  RadarLogoIcon,
} from "@/components/custom-icons";
import { EmailSetup3DVideo } from "@/components/email-setup-3d-video";

const highlights = [
  {
    icon: EmailForwardIcon,
    title: "Forward once, track automatically",
    body: "Forward job confirmations, interview invites, or offers to your personal Apply Radar address. We organize the company, role, and stage for you.",
  },
  {
    icon: FollowupPulseIcon,
    title: "Gentle 14-day follow-up nudges",
    body: "Never let a promising role go quiet. Apply Radar schedules a calm reminder after 14 days and clears it automatically the moment you hear back.",
  },
  {
    icon: InterviewGuideIcon,
    title: "Role-specific interview prep",
    body: "Get tailored practice questions, a step-by-step checklist, smart questions to ask, and curated guides matched to the exact role you applied for.",
  },
];

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <RadarLogoIcon size={20} />
          </span>
          <span>
            apply<span className="brand-light">radar</span>
          </span>
        </Link>
        <nav className="landing-nav-links" aria-label="Primary">
          <a href="#how-it-works">How it works</a>
          <Link href="/login" className="landing-signin">
            Sign in
          </Link>
          <Link href="/login" className="primary-button landing-cta-sm">
            Get started free <ArrowRight size={14} />
          </Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-pill">
            <span className="live-dot" /> Free &amp; open-source job search companion
          </div>
          <h1>
            Keep your job search calm,
            <span> clear, and automatic.</span>
          </h1>
          <p className="landing-lead">
            Stop digging through inbox threads and messy spreadsheets. Forward
            your job emails to Apply Radar and let every application, follow-up,
            and interview brief stay gently in focus.
          </p>
          <div className="landing-hero-actions">
            <Link href="/login" className="primary-button landing-cta-lg">
              Start tracking free <ArrowRight size={16} />
            </Link>
            <a href="#how-it-works" className="secondary-button landing-secondary-lg">
              Watch 18s walkthrough
            </a>
          </div>
          <div className="landing-trust">
            <span>
              <Check size={14} /> Works with Gmail &amp; Yahoo forwarding
            </span>
            <span>
              <ShieldCheck size={14} /> Only sees emails you forward
            </span>
            <span>
              <Check size={14} /> Free forever · MIT open source
            </span>
          </div>
        </section>

        <section id="how-it-works" className="landing-showcase">
          <div className="landing-section-head">
            <span>HOW IT WORKS</span>
            <h2>Connect your inbox in under a minute</h2>
            <p>
              No inbox passwords or risky OAuth permissions—just forward job
              emails to your private Apply Radar address.
            </p>
          </div>
          <EmailSetup3DVideo />
        </section>

        <section className="landing-features" aria-label="Key features">
          {highlights.map((item) => (
            <article className="landing-feature-card" key={item.title}>
              <span className="landing-feature-icon">
                <item.icon size={20} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </section>

        <section className="landing-bottom-cta">
          <h2>Ready for a calmer job search?</h2>
          <p>
            Create your free account, get your personal forwarding address, and
            keep every opportunity moving forward.
          </p>
          <Link href="/login" className="primary-button landing-cta-lg">
            Create your free account <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© 2026 Apply Radar · Open Source (MIT)</span>
        <span>Made for the ones who keep going ♥</span>
      </footer>
    </div>
  );
}
