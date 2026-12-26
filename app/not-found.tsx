import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RadarLogoIcon } from "@/components/custom-icons";

export default function NotFound() {
  return (
    <main className="auth-page">
      <div className="auth-top">
        <Link href="/" className="auth-back">
          <ArrowLeft size={14} /> Back to home
        </Link>
        <Link href="/" className="brand auth-brand">
          <span className="brand-mark">
            <RadarLogoIcon size={20} />
          </span>
          <span>
            apply<span className="brand-light">radar</span>
          </span>
        </Link>
      </div>
      <section className="auth-card">
        <div className="auth-eyebrow">
          <span className="live-dot" /> PAGE NOT FOUND
        </div>
        <h1>We couldn’t find that page.</h1>
        <p>
          The link may have moved or expired. Head back to Apply Radar to keep
          your search moving.
        </p>
        <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
          <Link href="/dashboard" className="primary-button">
            Open workspace
          </Link>
          <Link href="/" className="secondary-button">
            Home
          </Link>
        </div>
      </section>
      <div className="auth-bottom">
        © 2026 Aemmanuel <span>·</span> Your search, at your pace.
      </div>
    </main>
  );
}
