"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import {
  EmailForwardIcon,
  FollowupPulseIcon,
  InterviewGuideIcon,
} from "@/components/custom-icons";
import { QuickAddTrigger } from "./quick-add-trigger";

type Status = "applied" | "interview" | "offer" | "rejected";
type RecentApp = {
  id: string;
  company_name: string;
  job_role: string;
  status: Status;
  created_at: string;
};
type DueFollowup = {
  id: string;
  scheduled_for: string;
  applications: {
    company_name: string;
    job_role: string;
    status: Status;
  } | null;
};

const statusLabel: Record<Status, string> = {
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Closed",
};

export default function DashboardHome() {
  const [apps, setApps] = useState<RecentApp[]>([]);
  const [dueFollowups, setDueFollowups] = useState<DueFollowup[]>([]);
  const [displayName, setDisplayName] = useState("there");
  const [greeting, setGreeting] = useState("Hello");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const hour = new Date().getHours();
      setGreeting(
        hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
      );
      const client = getSupabaseBrowserClient();
      if (!client) {
        if (active) setLoading(false);
        return;
      }
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      if (!user || !active) {
        if (active) setLoading(false);
        return;
      }
      const firstName =
        typeof user.user_metadata.full_name === "string"
          ? user.user_metadata.full_name.split(/\s+/)[0]
          : (user.email?.split("@")[0] ?? "there");
      setDisplayName(firstName);

      const [profile, appRes, followupRes] = await Promise.all([
        client.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
        client
          .from("applications")
          .select("id,company_name,job_role,status,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
        client
          .from("followups")
          .select("id,scheduled_for,applications(company_name,job_role,status)")
          .eq("is_sent", false)
          .order("scheduled_for", { ascending: true }),
      ]);

      if (!active) return;
      if (profile.data?.full_name) {
        setDisplayName(profile.data.full_name.split(/\s+/)[0]);
      }
      if (appRes.data) setApps(appRes.data as RecentApp[]);
      if (followupRes.data) {
        const nowMs = Date.now();
        setDueFollowups(
          (followupRes.data as unknown as DueFollowup[]).filter(
            (item) =>
              item.applications?.status === "applied" &&
              new Date(item.scheduled_for).getTime() <= nowMs,
          ),
        );
      }
      setLoading(false);
    };

    const run = () => {
      if (active) void load();
    };
    const timer = window.setTimeout(run, 0);
    window.addEventListener("applyradar:application-added", run);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("applyradar:application-added", run);
    };
  }, []);

  const activeCount = apps.filter((a) => a.status !== "rejected").length;
  const interviewApps = apps.filter((a) => a.status === "interview");
  const nextInterview = interviewApps[0];
  const nextDue = dueFollowups[0];

  return (
    <section className="subpage home-bento-page">
      <div className="bento-grid home-bento-grid">
        {/* Hero Greeting Bento (Span 4, Deep Pine) */}
        <article className="bento-tile bento-span-4 bento-pine home-hero-tile">
          <span className="bento-label bento-label-light">TODAY’S FOCUS</span>
          <h1>
            {greeting}, <em>{displayName}.</em>
          </h1>
          <p>
            {dueFollowups.length > 0
              ? `You have ${dueFollowups.length} follow-up${dueFollowups.length === 1 ? "" : "s"} ready to send today.`
              : interviewApps.length > 0
                ? `You have ${interviewApps.length} active interview${interviewApps.length === 1 ? "" : "s"} in progress.`
                : "Your workspace is calm and clear—add a role or forward a job email to begin."}
          </p>
          <div className="home-hero-actions">
            <QuickAddTrigger className="ivory-button">
              <Plus size={15} /> Add application
            </QuickAddTrigger>
            <Link href="/dashboard/settings" className="pine-ghost-link">
              Email forwarding <ArrowRight size={14} />
            </Link>
          </div>
        </article>

        {/* Stacked Metric Bento (Span 2) */}
        <div className="bento-span-2 home-stat-stack">
          <Link href="/dashboard/applications" className="bento-stat-tile">
            <span>Active roles</span>
            <strong>{loading ? "—" : activeCount}</strong>
          </Link>
          <Link href="/dashboard/prep" className="bento-stat-tile bento-stat-sage">
            <span>Interviews</span>
            <strong>{loading ? "—" : interviewApps.length}</strong>
          </Link>
          <Link
            href="/dashboard/followups"
            className="bento-stat-tile bento-stat-terra"
          >
            <span>Follow-ups due</span>
            <strong>{loading ? "—" : dueFollowups.length}</strong>
          </Link>
        </div>

        {/* Recent Roles Bento (Span 4, Crisp White) */}
        <section className="bento-tile bento-span-4 bento-white">
          <div className="calm-card-head">
            <div>
              <h2>Recent roles</h2>
              <p>Your latest tracked applications.</p>
            </div>
            <Link href="/dashboard/applications" className="calm-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="calm-empty">Loading your applications…</div>
          ) : apps.length ? (
            <div className="calm-role-list">
              {apps.slice(0, 5).map((app) => (
                <Link
                  href="/dashboard/applications"
                  className="calm-role-row"
                  key={app.id}
                >
                  <span className="calm-role-avatar">
                    {app.company_name.charAt(0).toUpperCase()}
                  </span>
                  <div className="calm-role-copy">
                    <strong>{app.company_name}</strong>
                    <span>{app.job_role}</span>
                  </div>
                  <span className={`status-chip status-${app.status}`}>
                    <i /> {statusLabel[app.status]}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="calm-empty">
              <p>No roles tracked yet. Add one manually or forward a job email.</p>
              <QuickAddTrigger className="calm-link">
                Add your first application <ArrowRight size={14} />
              </QuickAddTrigger>
            </div>
          )}
        </section>

        {/* Up Next Bento (Span 2, Warm Sand) */}
        <aside className="bento-tile bento-span-2 bento-sand home-next-tile">
          <span className="bento-label">UP NEXT</span>
          {nextDue?.applications ? (
            <div className="calm-focus-box">
              <span className="bento-icon bento-icon-terra">
                <FollowupPulseIcon size={20} />
              </span>
              <h3>Follow up with {nextDue.applications.company_name}</h3>
              <p>
                It’s been 14 days since you applied for{" "}
                <b>{nextDue.applications.job_role}</b>. A brief note keeps your
                name top of mind.
              </p>
              <Link href="/dashboard/followups" className="primary-button calm-focus-cta">
                Open follow-ups <ArrowRight size={14} />
              </Link>
            </div>
          ) : nextInterview ? (
            <div className="calm-focus-box">
              <span className="bento-icon bento-icon-sage">
                <InterviewGuideIcon size={20} />
              </span>
              <h3>Prepare for {nextInterview.company_name}</h3>
              <p>
                Your <b>{nextInterview.job_role}</b> interview brief, practice
                questions, and checklist are ready.
              </p>
              <Link href="/dashboard/prep" className="primary-button calm-focus-cta">
                Open interview prep <ArrowRight size={14} />
              </Link>
            </div>
          ) : apps.length === 0 ? (
            <div className="calm-focus-box">
              <span className="bento-icon bento-icon-pine">
                <EmailForwardIcon size={20} />
              </span>
              <h3>Connect automatic forwarding</h3>
              <p>
                Forward job emails from Gmail or Yahoo to your personal address
                so every application tracks itself.
              </p>
              <Link href="/dashboard/settings" className="primary-button calm-focus-cta">
                Set up forwarding <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="calm-focus-box">
              <span className="bento-icon bento-icon-sage">
                <Check size={20} />
              </span>
              <h3>You’re all caught up</h3>
              <p>
                No follow-ups are due today. We’ll remind you automatically once
                a role hits 14 days without a reply.
              </p>
              <Link href="/dashboard/prep" className="secondary-button calm-focus-cta">
                Browse interview prep <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
