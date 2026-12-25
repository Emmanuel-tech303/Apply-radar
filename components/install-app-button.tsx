"use client";

import { useEffect, useState } from "react";
import { Download, Monitor, Share, Smartphone, X } from "lucide-react";
import { RadarLogoIcon } from "@/components/custom-icons";

type Platform = "ios" | "android" | "desktop";

function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(nav.standalone)
  );
}

export function InstallAppButton({
  variant = "pill",
  label = "Install app",
}: {
  variant?: "pill" | "secondary";
  label?: string;
}) {
  const [installed, setInstalled] = useState(false);
  const [hasPrompt, setHasPrompt] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [platform, setPlatform] = useState<Platform>("desktop");

  useEffect(() => {
    const sync = () => {
      setInstalled(isStandaloneMode());
      setHasPrompt(Boolean(window.__applyRadarInstallPrompt));
      setPlatform(detectPlatform());
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("applyradar:install-ready", sync);
    window.addEventListener("appinstalled", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("applyradar:install-ready", sync);
      window.removeEventListener("appinstalled", sync);
    };
  }, []);

  if (installed) return null;

  async function handleClick() {
    const promptEvent = window.__applyRadarInstallPrompt;
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        window.__applyRadarInstallPrompt = null;
        setHasPrompt(false);
        setInstalled(true);
      }
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        className={
          variant === "secondary"
            ? "secondary-button install-secondary-btn"
            : "topbar-pill-btn install-always-visible"
        }
        onClick={() => void handleClick()}
        title={
          hasPrompt
            ? "Install Apply Radar on this device"
            : "How to install Apply Radar on phone or desktop"
        }
      >
        <Download size={14} />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="provider-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowGuide(false);
          }}
        >
          <section
            className="provider-modal install-guide-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
          >
            <button
              type="button"
              className="provider-close"
              aria-label="Close install instructions"
              onClick={() => setShowGuide(false)}
            >
              <X size={16} />
            </button>

            <div className="install-guide-head">
              <span className="brand-mark">
                <RadarLogoIcon size={18} />
              </span>
              <div>
                <h2 id="install-guide-title">Install Apply Radar</h2>
                <p>Add Apply Radar to your home screen or desktop for 1-tap access.</p>
              </div>
            </div>

            <div className="install-platform-tabs" role="tablist" aria-label="Device type">
              <button
                type="button"
                role="tab"
                aria-selected={platform === "ios"}
                className={platform === "ios" ? "active" : ""}
                onClick={() => setPlatform("ios")}
              >
                <Smartphone size={13} /> iPhone / iPad
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={platform === "android"}
                className={platform === "android" ? "active" : ""}
                onClick={() => setPlatform("android")}
              >
                <Smartphone size={13} /> Android
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={platform === "desktop"}
                className={platform === "desktop" ? "active" : ""}
                onClick={() => setPlatform("desktop")}
              >
                <Monitor size={13} /> Desktop
              </button>
            </div>

            {platform === "ios" ? (
              <div className="steps">
                <div className="step">
                  <span className="step-number">1</span>
                  <div>
                    <strong>Open in Safari</strong>
                    <p>
                      Tap the <b>Share</b> icon (<Share size={12} style={{ display: "inline", verticalAlign: "-2px" }} />) at the bottom of Safari.
                    </p>
                  </div>
                </div>
                <div className="step">
                  <span className="step-number">2</span>
                  <div>
                    <strong>Add to Home Screen</strong>
                    <p>
                      Scroll down and tap <b>Add to Home Screen</b>, then tap <b>Add</b> in the top right.
                    </p>
                  </div>
                </div>
              </div>
            ) : platform === "android" ? (
              <div className="steps">
                <div className="step">
                  <span className="step-number">1</span>
                  <div>
                    <strong>Open Chrome menu</strong>
                    <p>
                      Tap the <b>⋮</b> menu button in the top-right corner of Chrome or Edge.
                    </p>
                  </div>
                </div>
                <div className="step">
                  <span className="step-number">2</span>
                  <div>
                    <strong>Tap Install app</strong>
                    <p>
                      Choose <b>Install app</b> (or <b>Add to Home screen</b>) and confirm to install.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="steps">
                <div className="step">
                  <span className="step-number">1</span>
                  <div>
                    <strong>Look at your address bar</strong>
                    <p>
                      Click the <b>Install</b> icon on the right side of the address bar in Chrome or Edge.
                    </p>
                  </div>
                </div>
                <div className="step">
                  <span className="step-number">2</span>
                  <div>
                    <strong>Or use the browser menu</strong>
                    <p>
                      Open <b>⋮ → Cast, save, and share → Install Apply Radar</b> and click <b>Install</b>.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
