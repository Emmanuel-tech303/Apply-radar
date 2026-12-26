"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { RadarLogoIcon } from "@/components/custom-icons";
import { SignInSchema, SignUpSchema } from "@/lib/validation";

type LoginField = "name" | "email" | "password";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("login");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") {
      const timer = window.setTimeout(() => setMode("signup"), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<LoginField, string>>
  >({});

  function clearFieldError(field: LoginField) {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    const validation = (
      mode === "signup" ? SignUpSchema : SignInSchema
    ).safeParse({ name, email, password });
    if (!validation.success) {
      const nextErrors: Partial<Record<LoginField, string>> = {};
      for (const issue of validation.error.issues) {
        const field = issue.path[0] as LoginField;
        nextErrors[field] ??= issue.message;
      }
      setFieldErrors(nextErrors);
      document.getElementById(`login-${Object.keys(nextErrors)[0]}`)?.focus();
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    setBusy(true);

    try {
      if (mode === "signup") {
        const registerRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
          }),
        });
        const registerPayload = (await registerRes.json().catch(() => ({}))) as {
          error?: string;
        };
        if (!registerRes.ok) {
          throw new Error(
            registerPayload.error ?? "We couldn’t create your account.",
          );
        }
      }

      const result = await signIn("credentials", {
        email: cleanEmail,
        password,
        redirect: false,
      });

      if (!result || result.error) {
        throw new Error(
          mode === "signup"
            ? "Account created, but automatic sign-in failed. Please sign in."
            : "Invalid email or password. Please check and try again.",
        );
      }

      router.push(mode === "signup" ? "/welcome" : "/dashboard");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t complete that request.",
      );
    } finally {
      setBusy(false);
    }
  }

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
          <span className="live-dot" /> YOUR NEXT CHAPTER STARTS HERE
        </div>
        <h1>
          {mode === "signup"
            ? "Keep your job search organized, one application at a time."
            : "Welcome back to your radar."}
        </h1>
        <p>
          {mode === "signup"
            ? "Save roles, track replies, get a follow-up reminder, and prepare for interviews."
            : "Pick up right where you left off."}
        </p>
        <form noValidate onSubmit={submit}>
          {mode === "signup" && (
            <div
              className={`form-field ${fieldErrors.name ? "field-invalid" : ""}`}
            >
              <label htmlFor="login-name">
                Your name <span className="required">*</span>
              </label>
              <input
                id="login-name"
                required
                autoComplete="name"
                value={name}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "login-name-error" : undefined
                }
                onChange={(event) => {
                  setName(event.target.value);
                  clearFieldError("name");
                }}
                placeholder="Kazeem A."
              />
              {fieldErrors.name && (
                <span className="field-error" id="login-name-error">
                  {fieldErrors.name}
                </span>
              )}
            </div>
          )}
          <div
            className={`form-field ${fieldErrors.email ? "field-invalid" : ""}`}
          >
            <label htmlFor="login-email">
              Email address <span className="required">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "login-email-error" : undefined
              }
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              placeholder="you@example.com"
            />
            {fieldErrors.email && (
              <span className="field-error" id="login-email-error">
                {fieldErrors.email}
              </span>
            )}
          </div>
          <div
            className={`form-field ${fieldErrors.password ? "field-invalid" : ""}`}
          >
            <label htmlFor="login-password">
              Password <span className="required">*</span>
            </label>
            <div className="password-input-wrap">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "login-password-error" : undefined
                }
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearFieldError("password");
                }}
                placeholder={
                  mode === "signup" ? "At least 8 characters" : "Your password"
                }
              />
              <button
                type="button"
                className="password-eye-btn"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="field-error" id="login-password-error">
                {fieldErrors.password}
              </span>
            )}
          </div>
          {error && <div className="auth-error">{error}</div>}
          <button className="primary-button auth-submit" disabled={busy}>
            {busy
              ? "One moment…"
              : mode === "signup"
                ? "Create your free account"
                : "Sign in"}
            <ArrowRight size={15} />
          </button>
        </form>
        <div className="auth-switch">
          {mode === "signup"
            ? "Already have an account?"
            : "New to Apply Radar?"}
          <button
            onClick={() => {
              setError("");
              setMode(mode === "signup" ? "login" : "signup");
            }}
          >
            {mode === "signup" ? "Sign in" : "Create an account"}
          </button>
        </div>
        <div className="auth-footnote">
          Free to start <span>·</span> Made for the ones who keep going
        </div>
      </section>
      <div className="auth-bottom">
        © 2026 Aemmanuel <span>·</span> Your search, at your pace.
      </div>
    </main>
  );
}
