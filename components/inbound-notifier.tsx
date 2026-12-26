"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";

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
    data: {
      url:
        item.status === "interview"
          ? "/dashboard/prep"
          : "/dashboard/applications",
    },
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
    let active = true;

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

    const poll = async (checkDue = false) => {
      if (!active || document.visibilityState !== "visible") return;
      try {
        const query = new URLSearchParams({ since: lastSeenRef.current });
        if (checkDue) query.set("checkDue", "1");
        const res = await fetch(`/api/notifications/poll?${query.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          inbound?: Array<{
            id: string;
            company_name: string;
            job_role: string;
            status: string;
            last_updated_at: string;
          }>;
          dueFollowup?: {
            id: string;
            company_name: string;
            job_role: string;
          } | null;
        };
        if (!active) return;
        for (const row of data.inbound ?? []) {
          announce(row);
        }
        if (
          checkDue &&
          data.dueFollowup &&
          !sessionStorage.getItem("applyradar:followup-nudged")
        ) {
          sessionStorage.setItem("applyradar:followup-nudged", "1");
          setToast({
            id: data.dueFollowup.id,
            company: data.dueFollowup.company_name,
            role: `${data.dueFollowup.job_role} — 14-day follow-up due`,
            status: "followup",
          });
        }
      } catch {
        /* Ignore transient polling errors */
      }
    };

    const shouldCheckDue = !sessionStorage.getItem("applyradar:followup-nudged");
    void poll(shouldCheckDue);

    const pollTimer = window.setInterval(() => {
      void poll(false);
    }, 20_000);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
    };
  }, []);

  if (!toast) return null;

  return (
    <aside className="inbound-toast" role="status" aria-live="polite">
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
