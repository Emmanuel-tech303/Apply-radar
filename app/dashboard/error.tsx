"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="subpage route-page">
      <div className="route-empty">
        <span className="eyebrow">SOMETHING PAUSED</span>
        <h2>We couldn’t load this view right now.</h2>
        <p>
          Your saved applications are safe. Try refreshing the page or head back
          to your workspace home.
        </p>
        <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
          <button type="button" className="primary-button" onClick={reset}>
            <RefreshCw size={14} /> Try again
          </button>
          <Link href="/dashboard" className="secondary-button">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
