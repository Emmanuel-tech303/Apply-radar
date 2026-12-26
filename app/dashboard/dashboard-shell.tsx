"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Bell,
  BellRing,
  BookOpen,
  BriefcaseBusiness,
  Clock3,
  Home,
  LogOut,
  Mail,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { RadarLogoIcon } from "@/components/custom-icons";
import { InboundNotifier } from "@/components/inbound-notifier";
import { InstallAppButton } from "@/components/install-app-button";
import { WorkspaceBreadcrumb } from "./breadcrumb";
import { QuickAddModal } from "./quick-add-modal";
import { QuickAddTrigger } from "./quick-add-trigger";

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [count, setCount] = useState(0);
  const [notifState, setNotifState] = useState<
    "default" | "granted" | "denied" | "unsupported"
  >("default");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if ("Notification" in window) {
        setNotifState(Notification.permission);
      } else {
        setNotifState("unsupported");
      }
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;
    const loadCount = async () => {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { totalCount?: number };
        if (typeof data.totalCount === "number") setCount(data.totalCount);
      } catch {
        /* Ignore transient count fetch errors */
      }
    };
    const onCountUpdated = (event: Event) => {
      const next = (event as CustomEvent<number>).detail;
      if (typeof next === "number") setCount(next);
    };
    if (pathname !== "/dashboard") {
      void loadCount();
    }
    const refresh = () => {
      if (pathname !== "/dashboard") void loadCount();
    };
    window.addEventListener("applyradar:count-updated", onCountUpdated);
    window.addEventListener("applyradar:application-added", refresh);
    return () => {
      active = false;
      window.removeEventListener("applyradar:count-updated", onCountUpdated);
      window.removeEventListener("applyradar:application-added", refresh);
    };
  }, [status, pathname]);

  async function enableNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    setNotifState(permission);
    if (permission !== "granted") return;

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
    if (
      !vapidKey ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    )
      return;
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const padding = "=".repeat((4 - (vapidKey.length % 4)) % 4);
        const base64 = (vapidKey + padding)
          .replace(/-/g, "+")
          .replace(/_/g, "/");
        const raw = window.atob(base64);
        const appServerKey = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) appServerKey[i] = raw.charCodeAt(i);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey,
        });
      }
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
    } catch {
      /* Fallback to in-app / foreground notifications if push manager is restricted */
    }
  }

  const name =
    session?.user?.name ||
    session?.user?.email?.split("@")[0] ||
    "Your account";
  const email = session?.user?.email || "";
  const initials =
    name
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "A";

  const navLink = (
    href: string,
    label: string,
    icon: ReactNode,
    active: boolean,
    countLabel?: number,
  ) => (
    <Link
      className={`nav-item ${active ? "active" : ""}`}
      href={href}
      onClick={() => setMobileMenu(false)}
      key={label}
    >
      {icon}
      <span>{label}</span>
      {countLabel !== undefined && countLabel > 0 && (
        <span className="nav-count">{countLabel}</span>
      )}
    </Link>
  );

  const pageTitle =
    pathname === "/dashboard"
      ? "Home"
      : pathname === "/dashboard/applications"
        ? "Applications"
        : pathname === "/dashboard/followups"
          ? "Follow-ups"
          : pathname === "/dashboard/prep"
            ? "Interview Prep"
            : "Email & Setup";

  if (status !== "authenticated") {
    return (
      <main className="auth-gate-screen" aria-busy="true">
        <span className="brand-mark">
          <RadarLogoIcon size={22} />
        </span>
        <p>Opening your workspace…</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <Link href="/dashboard" className="brand-home-link">
            <span className="brand-mark">
              <RadarLogoIcon size={20} />
            </span>
            <span>
              apply<span className="brand-light">radar</span>
            </span>
          </Link>
          <button
            className="close-menu"
            aria-label="Close menu"
            onClick={() => setMobileMenu(false)}
          >
            <X size={18} />
          </button>
        </div>

        <QuickAddTrigger
          className="primary-button sidebar-add-btn"
          ariaLabel="Add an application"
          onClick={() => setMobileMenu(false)}
        >
          <Plus size={15} /> New application
        </QuickAddTrigger>

        <nav className="side-nav" aria-label="Workspace navigation">
          {navLink(
            "/dashboard",
            "Home",
            <Home size={17} />,
            pathname === "/dashboard",
          )}
          {navLink(
            "/dashboard/applications",
            "Applications",
            <BriefcaseBusiness size={17} />,
            pathname === "/dashboard/applications",
            count,
          )}
          {navLink(
            "/dashboard/followups",
            "Follow-ups",
            <Clock3 size={17} />,
            pathname === "/dashboard/followups",
          )}
          {navLink(
            "/dashboard/prep",
            "Interview Prep",
            <BookOpen size={17} />,
            pathname === "/dashboard/prep",
          )}
          {navLink(
            "/dashboard/settings",
            "Email & Setup",
            <Mail size={17} />,
            pathname === "/dashboard/settings" ||
              pathname === "/dashboard/inbox",
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-row">
            <div className="avatar avatar-large">{initials}</div>
            <div className="profile-info">
              <strong>{name}</strong>
              <span>{email}</span>
            </div>
            <button
              className="profile-logout"
              aria-label="Sign out of Apply Radar"
              title="Sign out"
              onClick={() => void signOut({ callbackUrl: "/" })}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
      {mobileMenu && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
        />
      )}
      <section className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-toggle"
            aria-label="Open navigation"
            onClick={() => setMobileMenu(true)}
          >
            <Menu size={19} />
          </button>
          <WorkspaceBreadcrumb current={pageTitle} />
          <div className="topbar-actions">
            <InstallAppButton variant="pill" label="Install" />
            {notifState !== "unsupported" && notifState !== "denied" && (
              <button
                type="button"
                className={`topbar-pill-btn ${notifState === "granted" ? "is-active" : ""}`}
                onClick={() => void enableNotifications()}
                title={
                  notifState === "granted"
                    ? "Email arrival alerts enabled"
                    : "Enable browser alerts when job emails arrive"
                }
              >
                {notifState === "granted" ? (
                  <>
                    <BellRing size={14} /> <span>Alerts on</span>
                  </>
                ) : (
                  <>
                    <Bell size={14} /> <span>Enable alerts</span>
                  </>
                )}
              </button>
            )}
            <Link
              className="avatar avatar-top"
              href="/dashboard/settings"
              aria-label="Open email setup"
            >
              {initials}
            </Link>
          </div>
        </header>
        {children}
      </section>
      <InboundNotifier />
      <QuickAddModal />
    </main>
  );
}
