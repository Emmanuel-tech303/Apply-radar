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
    <section className="subpage calm-home">
      <div className="calm-header">
        <div>
          <h1>
            {greeting}, {displayName}.
          </h1>
          <p>
            A calm view of your job search—focus on what actually needs your
            attention today.
          </p>
        </div>
        <QuickAddTrigger className="primary-button calm-add-btn">
          <Plus size={16} /> Add application
        </QuickAddTrigger>
      </div>

      <div className="calm-summary">
        <Link href="/dashboard/applications" className="calm-metric">
          <span>Active roles</span>
          <strong>{loading ? "—" : activeCount}</strong>
        </Link>
        <Link href="/dashboard/prep" className="calm-metric calm-metric-accent">
          <span>Interviews</span>
          <strong>{loading ? "—" : interviewApps.length}</strong>
        </Link>
        <Link href="/dashboard/followups" className="calm-metric">
          <span>Follow-ups due</span>
          <strong>{loading ? "—" : dueFollowups.length}</strong>
        </Link>
      </div>

      <div className="calm-grid">
        <section className="calm-card">
          <div className="calm-card-head">
            <div>
              <h2>Recent roles</h2>
              <p>Your latest applications at a glance.</p>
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

        <aside className="calm-card calm-focus-card">
          <h2>Up next</h2>
          {nextDue?.applications ? (
            <div className="calm-focus-box">
              <span className="calm-focus-icon">
                <FollowupPulseIcon size={20} />
              </span>
              <h3>Follow up with {nextDue.applications.company_name}</h3>
              <p>
                It’s been 14 days since you applied for{" "}
                <b>{nextDue.applications.job_role}</b>. A short check-in note
                keeps your name top of mind.
              </p>
              <Link href="/dashboard/followups" className="primary-button calm-focus-cta">
                Open follow-ups <ArrowRight size={15} />
              </Link>
            </div>
          ) : nextInterview ? (
            <div className="calm-focus-box">
              <span className="calm-focus-icon calm-focus-green">
                <InterviewGuideIcon size={20} />
              </span>
              <h3>Prepare for {nextInterview.company_name}</h3>
              <p>
                Your <b>{nextInterview.job_role}</b> interview brief, practice
                questions, and checklist are ready.
              </p>
              <Link href="/dashboard/prep" className="primary-button calm-focus-cta">
                Open interview prep <ArrowRight size={15} />
              </Link>
            </div>
          ) : apps.length === 0 ? (
            <div className="calm-focus-box">
              <span className="calm-focus-icon">
                <EmailForwardIcon size={20} />
              </span>
              <h3>Connect automatic forwarding</h3>
              <p>
                Forward job emails from Gmail or Yahoo to your personal Apply
                Radar address so every application updates itself.
              </p>
              <Link href="/dashboard/settings" className="primary-button calm-focus-cta">
                Set up email forwarding <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="calm-focus-box">
              <span className="calm-focus-icon calm-focus-green">
                <Check size={20} />
              </span>
              <h3>You’re all caught up</h3>
              <p>
                No follow-ups are overdue right now. We’ll nudge you
                automatically when a role hits 14 days without a reply.
              </p>
              <Link href="/dashboard/prep" className="secondary-button calm-focus-cta">
                Browse interview prep <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
