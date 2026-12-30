"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  EmailForwardIcon,
  GmailBadgeIcon,
  YahooBadgeIcon,
} from "@/components/custom-icons";
import { EmailSetupModalPlayer } from "@/components/email-setup-modal-player";
import { ModalDialog } from "@/components/modal-dialog";

type LinkedEmail = {
  id: string;
  email_address: string;
  is_verified: boolean;
};

const GMAIL_FILTER_QUERY =
  '("application" OR "interview" OR "offer" OR "unfortunately" OR "moving forward" OR "assessment" OR "recruiting" OR "careers" OR "talent" OR "hiring" OR "greenhouse" OR "lever" OR "workday" OR "ashby")';

export default function SettingsPage() {
  const [copied, setCopied] = useState(false);
  const [copiedFilter, setCopiedFilter] = useState(false);
  const [provider, setProvider] = useState<"gmail" | "yahoo" | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [alias, setAlias] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [linkedEmails, setLinkedEmails] = useState<LinkedEmail[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationLink, setVerificationLink] = useState("");

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          accountEmail?: string;
          assigned_alias?: string;
          forwarding_verification_code?: string | null;
          forwarding_verification_link?: string | null;
          linkedEmails?: LinkedEmail[];
        };
        if (!active) return;
        if (data.accountEmail) {
          setAccountEmail((curr) =>
            curr === data.accountEmail ? curr : data.accountEmail!,
          );
        }
        if (data.assigned_alias) {
          setAlias((curr) =>
            curr === data.assigned_alias ? curr : data.assigned_alias!,
          );
        }
        if (data.forwarding_verification_code) {
          setVerificationCode((curr) =>
            curr === data.forwarding_verification_code
              ? curr
              : data.forwarding_verification_code!,
          );
        }
        if (data.forwarding_verification_link) {
          setVerificationLink((curr) =>
            curr === data.forwarding_verification_link
              ? curr
              : data.forwarding_verification_link!,
          );
        }
        if (data.linkedEmails) {
          const nextLinked = data.linkedEmails;
          setLinkedEmails((curr) =>
            curr.length === nextLinked.length &&
            curr.every(
              (item, i) =>
                item.id === nextLinked[i].id &&
                item.email_address === nextLinked[i].email_address &&
                item.is_verified === nextLinked[i].is_verified,
            )
              ? curr
              : nextLinked,
          );
        }
      } catch {
        /* Ignore transient polling errors */
      }
    };

    void loadProfile();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadProfile();
      }
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  async function copy() {
    if (!alias) return;
    await navigator.clipboard.writeText(alias);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function copyFilter() {
    await navigator.clipboard.writeText(GMAIL_FILTER_QUERY);
    setCopiedFilter(true);
    window.setTimeout(() => setCopiedFilter(false), 1600);
  }

  async function toggleReminderEmail(connect: boolean, existingId?: string) {
    if (!accountEmail) return;
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connect, existingId }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        linkedEmails?: LinkedEmail[];
        verificationSent?: boolean;
        error?: string;
      };
      if (res.ok && payload.linkedEmails) {
        setLinkedEmails(payload.linkedEmails);
        setNotice(
          !connect
            ? "Follow-up reminder emails paused."
            : payload.verificationSent === true
              ? "Check your inbox and confirm your address to start reminders."
              : payload.verificationSent === false
                ? "We couldn’t send the confirmation email. Please try again later."
                : "Follow-up reminders enabled for your email.",
        );
      } else if (payload.error) {
        setNotice(payload.error);
      }
    } finally {
      setBusy(false);
    }
  }

  const handleCloseProvider = useCallback(() => setProvider(null), []);
  const handleCloseVideo = useCallback(() => setShowVideo(false), []);

  const connectedReminder = linkedEmails.find(
    (item) => item.email_address.toLowerCase() === accountEmail.toLowerCase(),
  );

  return (
    <section className="subpage calm-settings">
      <div className="subpage-heading">
        <h1>Email &amp; automatic forwarding</h1>
        <p className="subpage-intro">
          Follow the 3-step guide below to connect your inbox—or watch the short
          narrated walkthrough if you prefer a visual tour.
        </p>
      </div>

      <div className="settings-grid">
        <section className="settings-card" id="forwarding">
          <div className="card-kicker">
            <EmailForwardIcon size={15} /> STEP 1 · COPY YOUR ADDRESS
          </div>
          <h2>Your private forwarding address</h2>
          <p>
            Copy this personal address and add it to your email forwarding
            settings. Only messages sent here enter your tracker.
          </p>
          <div className="alias-box">
            <span>{alias || "Loading your personal address…"}</span>
            <button disabled={!alias} onClick={copy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}{" "}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {verificationCode && (
            <div className="verification-code">
              <span>GOOGLE FORWARDING CODE</span>
              <strong>{verificationCode}</strong>
              <small>
                Enter this code in Gmail’s forwarding settings to finish setup.
              </small>
            </div>
          )}
          {verificationLink && (
            <div className="verification-code">
              <span>GMAIL CONFIRMATION IS READY</span>
              <a
                href={verificationLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                Confirm this forwarding address <ExternalLink size={12} />
              </a>
              <small>
                Only open this link if you just requested forwarding to the
                address above.
              </small>
            </div>
          )}
        </section>

        <section className="settings-card">
          <div className="card-kicker">
            <ShieldCheck size={15} /> STEP 2 · CONNECT YOUR INBOX
          </div>
          <h2>Quick setup guide</h2>
          <ol className="inline-setup-guide">
            <li>
              <strong>Open your email settings</strong> — In Gmail, go to{" "}
              <em>Settings → See all settings → Forwarding and POP/IMAP</em>.
            </li>
            <li>
              <strong>Add your Apply Radar address</strong> — Click{" "}
              <em>Add a forwarding address</em>, paste the address on the left,
              and confirm.
            </li>
            <li>
              <strong>Confirm &amp; filter job mail</strong> — Your Gmail code
              and link appear automatically on this page. Confirm it, then paste
              this smart filter into Gmail’s <em>Has the words</em> box so
              applications, interviews, offers, and rejections are caught while
              personal mail stays private:
            </li>
          </ol>

          <div className="alias-box filter-copy-box">
            <span>{GMAIL_FILTER_QUERY}</span>
            <button type="button" onClick={() => void copyFilter()}>
              {copiedFilter ? <Check size={14} /> : <Copy size={14} />}{" "}
              {copiedFilter ? "Copied" : "Copy filter"}
            </button>
          </div>

          <div className="provider-list">
            <button
              disabled={!alias}
              className={`provider-row ${provider === "gmail" ? "provider-active" : ""}`}
              onClick={() => setProvider(provider === "gmail" ? null : "gmail")}
            >
              <span className="provider-glyph provider-svg-glyph">
                <GmailBadgeIcon size={22} />
              </span>
              <span>
                <strong>Detailed Gmail steps</strong>
                <span>Free auto-forwarding &amp; job filters</span>
              </span>
              <ArrowRight size={15} />
            </button>
            <button
              disabled={!alias}
              className={`provider-row ${provider === "yahoo" ? "provider-active" : ""}`}
              onClick={() => setProvider(provider === "yahoo" ? null : "yahoo")}
            >
              <span className="provider-glyph provider-svg-glyph">
                <YahooBadgeIcon size={22} />
              </span>
              <span>
                <strong>Detailed Yahoo Mail steps</strong>
                <span>Auto-forwarding may require Mail Plus</span>
              </span>
              <ArrowRight size={15} />
            </button>
          </div>

          <ModalDialog
            open={Boolean(provider)}
            onClose={handleCloseProvider}
            ariaLabel={`${provider === "gmail" ? "Gmail" : "Yahoo Mail"} forwarding setup`}
            className="provider-dialog-shell"
          >
            {provider && (
              <div className="provider-modal">
                <button
                  className="provider-close"
                  aria-label="Close instructions"
                  onClick={handleCloseProvider}
                >
                  <X size={16} />
                </button>
                <div className="steps">
                  <div className="setup-note">
                    {provider === "gmail"
                      ? "Use your desktop browser or request the desktop site on mobile; Gmail’s forwarding controls live in full settings."
                      : "Yahoo automatic forwarding is a Mail Plus feature and may not be available in every region."}
                  </div>
                  {provider === "gmail" ? (
                    <>
                      <div className="step">
                        <span className="step-number">1</span>
                        <div>
                          <strong>Open Gmail settings</strong>
                          <p>
                            Go to <b>mail.google.com</b>, sign in, and open{" "}
                            <b>Settings → See all settings</b>.
                          </p>
                        </div>
                      </div>
                      <div className="step">
                        <span className="step-number">2</span>
                        <div>
                          <strong>Add your forwarding address</strong>
                          <p>
                            Open <b>Forwarding and POP/IMAP</b>, choose{" "}
                            <b>Add a forwarding address</b>, and paste{" "}
                            <b>{alias}</b>.
                          </p>
                        </div>
                      </div>
                      <div className="step">
                        <span className="step-number">3</span>
                        <div>
                          <strong>Confirm and enable forwarding</strong>
                          <p>
                            Your confirmation link and 9-digit code will appear
                            automatically on this page. Confirm it, then create
                            a Gmail filter for job emails and save changes.
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="step">
                        <span className="step-number">1</span>
                        <div>
                          <strong>Check Mail Plus availability</strong>
                          <p>
                            In Yahoo Mail, open <b>Settings → Mailboxes</b>.
                            Auto-forwarding requires an eligible Yahoo Mail Plus
                            plan.
                          </p>
                        </div>
                      </div>
                      <div className="step">
                        <span className="step-number">2</span>
                        <div>
                          <strong>Add the forwarding address</strong>
                          <p>
                            Select your mailbox, enter <b>{alias}</b> under{" "}
                            <b>Forwarding</b>, then choose <b>Verify</b>.
                          </p>
                        </div>
                      </div>
                      <div className="step">
                        <span className="step-number">3</span>
                        <div>
                          <strong>Confirm your address</strong>
                          <p>Complete Yahoo’s verification instructions.</p>
                        </div>
                      </div>
                    </>
                  )}
                  <a
                    className="provider-help"
                    href={
                      provider === "gmail"
                        ? "https://support.google.com/mail/answer/10957"
                        : "https://help.yahoo.com/kb/mail/SLN22028.html"
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open {provider === "gmail" ? "Gmail" : "Yahoo"} help center{" "}
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            )}
          </ModalDialog>
        </section>

        <section className="settings-card settings-wide explainer-optin-card">
          <div className="explainer-optin-head">
            <div>
              <div className="card-kicker">OPTIONAL VIDEO WALKTHROUGH</div>
              <h2>Prefer to watch where to click?</h2>
              <p>
                Open our short narrated tutorial showing every exact click in
                Apply Radar and Gmail—from copying your address to filtering
                only job emails.
              </p>
            </div>
            <button
              type="button"
              className="primary-button"
              onClick={() => setShowVideo(true)}
            >
              <Play size={15} /> Watch explainer video
            </button>
          </div>
        </section>

        <EmailSetupModalPlayer open={showVideo} onClose={handleCloseVideo} />

        <section className="settings-card settings-wide">
          <div className="card-kicker">
            <Mail size={15} /> REMINDER EMAILS
          </div>
          <h2>Where 14-day follow-up nudges are sent</h2>
          <p>
            When an application has been waiting 14 days without a reply, we can
            send a gentle reminder to your email.
          </p>
          {notice && (
            <div className="success-message">
              <Check size={14} /> {notice}
            </div>
          )}
          {accountEmail && (
            <div className="linked-email-row">
              <Mail size={16} />
              <div>
                <strong>{accountEmail}</strong>
                <span>
                  {!connectedReminder
                    ? "Reminders currently paused"
                    : connectedReminder.is_verified
                      ? "Reminders enabled"
                      : "Waiting for you to confirm this address"}
                </span>
              </div>
              {connectedReminder && !connectedReminder.is_verified && (
                <button
                  className="primary-button"
                  disabled={busy}
                  onClick={() => void toggleReminderEmail(true)}
                >
                  Send link again
                </button>
              )}
              {connectedReminder ? (
                <button
                  className="secondary-button"
                  disabled={busy}
                  onClick={() =>
                    void toggleReminderEmail(false, connectedReminder.id)
                  }
                >
                  {busy ? "Saving…" : "Pause reminders"}
                </button>
              ) : (
                <button
                  className="primary-button"
                  disabled={busy}
                  onClick={() => void toggleReminderEmail(true)}
                >
                  {busy ? "Enabling…" : "Enable reminders"}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
