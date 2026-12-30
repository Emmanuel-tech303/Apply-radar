import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { RadarLogoIcon } from "@/components/custom-icons";
import { ConfirmButton } from "./confirm-button";

export const metadata: Metadata = {
  title: "Confirm your email — Apply Radar",
  robots: { index: false },
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

async function Confirmation({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return typeof token === "string" ? (
    <ConfirmButton token={token} />
  ) : (
    <p className="auth-error">This confirmation link is incomplete.</p>
  );
}

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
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
      <section className="auth-card" style={{ textAlign: "center" }}>
        <div className="auth-eyebrow" style={{ justifyContent: "center" }}>
          <span className="live-dot" /> EMAIL CONFIRMATION
        </div>
        <h1>Confirm your email</h1>
        <p>
          We only send 14-day follow-up reminders to addresses their owners
          have confirmed.
        </p>
        <Suspense fallback={<p>Loading…</p>}>
          <Confirmation searchParams={searchParams} />
        </Suspense>
      </section>
      <div className="auth-bottom">
        © 2026 Aemmanuel <span>·</span> Your search, at your pace.
      </div>
    </main>
  );
}
