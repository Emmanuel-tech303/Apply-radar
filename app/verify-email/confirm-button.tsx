"use client";

import Link from "next/link";
import { useState } from "react";

export function ConfirmButton({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function confirm() {
    setState("busy");
    setError("");
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).catch(() => null);
    if (res?.ok) return setState("done");
    const payload = (await res?.json().catch(() => null)) as { error?: string } | null;
    setError(payload?.error ?? "Could not confirm your email.");
    setState("idle");
  }

  if (state === "done") {
    return (
      <p>
        Email confirmed. Reminders are on. <Link href="/dashboard">Go to your dashboard</Link>
      </p>
    );
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button className="primary-button" disabled={state === "busy"} onClick={() => void confirm()}>
        {state === "busy" ? "Confirming…" : "Confirm my email"}
      </button>
    </>
  );
}
