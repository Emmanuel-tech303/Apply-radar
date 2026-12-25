"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type ToastNotice = {
  id: string;
  company: string;
  role: string;
  status: string;
};

const statusCopy: Record<string, string> = {
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Gallery of Trying",
};

function notifyBrowser(item: ToastNotice) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const title = `Apply Radar saw your email from ${item.company}`;
  const body = `${item.role} — updated to ${statusCopy[item.status] ?? item.status}.`;
  const options = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: `apply-radar-email-${item.id}`,
    data: { url: item.status === "interview" ? "/dashboard/prep" : "/dashboard/applications" },
  };

  if ("serviceWorker" in navigator) {
    void navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(title, options))
      .catch(() => {
        try {
          new Notification(title, options);
        } catch {
          /* Ignore unsupported notification environments */
        }
      });
  } else {
    try {
      new Notification(title, options);
    } catch {
      /* Ignore unsupported notification environments */
    }
  }
}

export function InboundNotifier() {
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const lastSeenRef = useRef<string>(new Date().toISOString());
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) return;

    let active = true;
    let pollTimer: number | undefined;
    let channel: ReturnType<typeof client.channel> | null = null;

    const announce = (row: {
      id: string;
      company_name: string;
      job_role: string;
      status: string;
      last_updated_at?: string;
    }) => {
      const dedupeKey = `${row.id}:${row.last_updated_at ?? row.status}`;
      if (seenIdsRef.current.has(dedupeKey)) return;
      seenIdsRef.current.add(dedupeKey);
      if (row.last_updated_at && row.last_updated_at > lastSeenRef.current) {
        lastSeenRef.current = row.last_updated_at;
      }

      const item: ToastNotice = {
        id: row.id,
        company: row.company_name,
        role: row.job_role,
        status: row.status,
      };
      setToast(item);
      notifyBrowser(item);
      window.dispatchEvent(new Event("applyradar:application-added"));
    };

    void client.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const userId = data.user.id;

      // 1. Live Supabase Realtime subscription
      channel = client
        .channel(`inbound-emails-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "applications",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const record = payload.new as {
              id?: string;
              company_name?: string;
              job_role?: string;
              status?: string;
              source?: string;
              last_updated_at?: string;
            } | null;
            if (record?.id && record.source === "email" && record.company_name) {
              announce({
                id: record.id,
                company_name: record.company_name,
                job_role: record.job_role ?? "Application",
                status: record.status ?? "applied",
                last_updated_at: record.last_updated_at,
              });
            }
          },
        )
        .subscribe();

      // 2. Gentle 25s fallback poll in case Realtime isn't enabled on the table
      pollTimer = window.setInterval(() => {
        void client
          .from("applications")
          .select("id,company_name,job_role,status,last_updated_at")
          .eq("user_id", userId)
          .eq("source", "email")
          .gt("last_updated_at", lastSeenRef.current)
          .order("last_updated_at", { ascending: false })
          .limit(3)
          .then(({ data: rows }) => {
            if (!active || !rows?.length) return;
            for (const row of rows) {
              announce(row);
            }
          });
      }, 25_000);

      // 3. Check for due 14-day follow-ups once per session as an in-app safety net
      if (!sessionStorage.getItem("applyradar:followup-nudged")) {
        void client
          .from("followups")
          .select("id,scheduled_for,applications(company_name,job_role,status)")
          .eq("is_sent", false)
          .lte("scheduled_for", new Date().toISOString())
          .limit(1)
          .then(({ data: dueRows }) => {
            if (!active || !dueRows?.length) return;
            const first = dueRows[0] as unknown as {
              id: string;
              applications: { company_name: string; job_role: string; status: string } | null;
            };
            if (first.applications?.status === "applied") {
              sessionStorage.setItem("applyradar:followup-nudged", "1");
              setToast({
                id: first.id,
                company: first.applications.company_name,
                role: `${first.applications.job_role} — 14-day follow-up due`,
                status: "followup",
              });
            }
          });
      }
    });

    return () => {
      active = false;
      if (pollTimer) window.clearInterval(pollTimer);
      if (channel) void client.removeChannel(channel);
    };
  }, []);

  if (!toast) return null;

  return (
    <aside
      className="inbound-toast"
      role="status"
      aria-live="polite"
    >
      <span className="inbound-toast-icon">
        <Bell size={16} />
      </span>
      <div className="inbound-toast-copy">
        <strong>
          {toast.status === "followup"
            ? `14-day reminder · ${toast.company}`
            : `We received your email · ${toast.company}`}
        </strong>
        <span>
          {toast.status === "followup" ? (
            toast.role
          ) : (
            <>
              {toast.role} updated to{" "}
              <b>{statusCopy[toast.status] ?? toast.status}</b>.
            </>
          )}
        </span>
      </div>
      <Link
        href={
          toast.status === "followup"
            ? "/dashboard/followups"
            : toast.status === "interview"
              ? "/dashboard/prep"
              : "/dashboard/applications"
        }
        className="inbound-toast-link"
        onClick={() => setToast(null)}
      >
        View
      </Link>
      <button
        type="button"
        className="inbound-toast-close"
        onClick={() => setToast(null)}
        aria-label="Dismiss notification"
      >
        <X size={15} />
      </button>
    </aside>
  );
}
