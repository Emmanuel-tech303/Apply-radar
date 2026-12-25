import Link from "next/link";
import { ArrowRight, Check, Lock, Mail } from "lucide-react";
import {
  EmailForwardIcon,
  FollowupPulseIcon,
  InterviewGuideIcon,
  RadarLogoIcon,
} from "@/components/custom-icons";
import { InstallAppButton } from "@/components/install-app-button";

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <RadarLogoIcon size={19} />
          </span>
          <span>
            apply<span className="brand-light">radar</span>
          </span>
        </Link>
        <nav className="landing-nav-links" aria-label="Primary">
          <a href="#bento-tour">How it works</a>
          <Link href="/login" className="landing-signin">
            Sign in
          </Link>
          <Link href="/login?mode=signup" className="primary-button landing-cta-sm">
            Start free <ArrowRight size={14} />
          </Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <p className="landing-kicker">Your calm job search workspace</p>
          <h1>
            Your job search, <em>finally calm.</em>
          </h1>
          <p className="landing-lead">
            Stop digging through inbox threads and messy spreadsheets. Forward
            job emails to your private Apply Radar address—every role, 14-day
            follow-up, and interview brief stays neatly organized.
          </p>
          <div className="landing-hero-actions">
            <Link href="/login?mode=signup" className="primary-button landing-cta-lg">
              Create your free account <ArrowRight size={16} />
            </Link>
            <InstallAppButton variant="secondary" label="Install app" />
            <a href="#bento-tour" className="secondary-button landing-secondary-lg">
              Explore how it works
            </a>
          </div>
        </section>

        <section
          id="bento-tour"
          className="bento-grid landing-bento"
          aria-label="Product overview"
        >
          {/* Bento Tile 1: Clean Editorial Flow Preview (Span 4, Deep Pine) */}
          <article className="bento-tile bento-span-4 bento-pine">
            <div className="bento-tile-head">
              <span className="bento-label bento-label-light">
                AUTOMATIC FORWARDING
              </span>
              <h2>Forward a job email. Everything else updates itself.</h2>
              <p>
                Connect Gmail or Yahoo in under a minute using our guided
                in-app walkthrough—no inbox passwords or browser extensions.
              </p>
            </div>
            <div className="landing-flow-preview">
              <div className="landing-flow-mail">
                <div className="landing-flow-mail-top">
                  <Mail size={14} />
                  <span>recruiting@stripe.com</span>
                </div>
                <strong>Interview Invitation — Frontend Engineer</strong>
                <p>
                  “Hi Alex, we’d love to schedule a 30-minute conversation with
                  our engineering team this week…”
                </p>
              </div>
              <span className="landing-flow-arrow" aria-hidden="true">
                <ArrowRight size={18} />
              </span>
              <div className="landing-flow-result">
                <div className="landing-flow-result-top">
                  <span className="landing-flow-logo">S</span>
                  <div>
                    <strong>Stripe</strong>
                    <small>Frontend Engineer</small>
                  </div>
                  <span className="landing-flow-pill">Interview</span>
                </div>
                <div className="landing-flow-tags">
                  <span>
                    <Check size={12} /> Stage synced
                  </span>
                  <span>
                    <Check size={12} /> Brief ready
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* Bento Tile 2: Privacy / Private Alias (Span 2, Warm Sand) */}
          <article className="bento-tile bento-span-2 bento-sand">
            <span className="bento-icon bento-icon-pine">
              <EmailForwardIcon size={20} />
            </span>
            <span className="bento-label">PRIVATE BY DESIGN</span>
            <h3>Zero inbox permissions</h3>
            <p>
              Every account gets a unique forwarding address. We only process
              messages you choose to forward—nothing else in your inbox.
            </p>
            <div className="bento-alias-preview">
              <code>you+9f4c2a@...</code>
              <span>
                <Lock size={12} /> Private
              </span>
            </div>
            <ul className="bento-mini-checks">
              <li>
                <Check size={14} /> Works with Gmail filters
              </li>
              <li>
                <Check size={14} /> Remove forwarding anytime
              </li>
              <li>
                <Check size={14} /> Free to start · Private by design
              </li>
            </ul>
          </article>

          {/* Bento Tile 3: 14-day Follow-up Timeline (Span 2, Crisp White) */}
          <article className="bento-tile bento-span-2 bento-white">
            <span className="bento-icon bento-icon-terra">
              <FollowupPulseIcon size={20} />
            </span>
            <span className="bento-label bento-label-terra">
              FOLLOW-UP RHYTHM
            </span>
            <h3>Gentle 14-day nudges</h3>
            <p>
              Every new application schedules a calm check-in reminder 14 days
              later—and cancels automatically the moment a recruiter replies.
            </p>
            <div className="bento-timeline">
              <div className="bento-tl-step">
                <span className="bento-tl-dot" />
                <div>
                  <strong>Day 1 · Applied</strong>
                  <small>Logged via forwarded email</small>
                </div>
              </div>
              <div className="bento-tl-line" />
              <div className="bento-tl-step bento-tl-active">
                <span className="bento-tl-dot bento-tl-dot-terra" />
                <div>
                  <strong>Day 14 · Ready to nudge</strong>
                  <small>1-click draft follow-up note</small>
                </div>
              </div>
            </div>
          </article>

          {/* Bento Tile 4: Role-Specific Interview Briefs (Span 4, Crisp White) */}
          <article className="bento-tile bento-span-4 bento-white bento-split">
            <div className="bento-split-copy">
              <span className="bento-icon bento-icon-sage">
                <InterviewGuideIcon size={20} />
              </span>
              <span className="bento-label bento-label-sage">
                TAILORED PREPARATION
              </span>
              <h3>Role-specific interview briefs &amp; recovery plans</h3>
              <p>
                When a role moves to interview, Apply Radar builds a structured
                brief with domain questions, smart questions to ask, a checkable
                prep plan, and curated reading. And if a role closes, switch to
                Rejection Recovery to sharpen your next round.
              </p>
            </div>
            <div className="bento-brief-mock">
              <div className="bento-brief-head">
                <span>FRONTEND ENGINEERING · BRIEF</span>
                <strong>Stripe</strong>
              </div>
              <div className="bento-brief-item bento-brief-done">
                <Check size={13} /> Map 4 shipped projects to role requirements
              </div>
              <div className="bento-brief-item bento-brief-done">
                <Check size={13} /> Rehearse 3 concise STAR stories (&lt;2 min)
              </div>
              <div className="bento-brief-item">
                <span className="bento-brief-box" /> Practice component state &amp;
                accessibility walkthrough
              </div>
            </div>
          </article>
        </section>

        <section className="landing-closing">
          <h2>Ready for a calmer job search?</h2>
          <p>
            Built to keep your focus on the conversations that matter—without
            constantly refreshing your inbox.
          </p>
          <Link href="/login?mode=signup" className="primary-button landing-cta-lg">
            Get started free <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© 2026 Aemmanuel · Apply Radar</span>
        <span>Made for the ones who keep going</span>
      </footer>
    </div>
  );
}
