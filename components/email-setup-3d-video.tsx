"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import {
  EmailForwardIcon,
  GmailBadgeIcon,
  InterviewSparkIcon,
  RadarLogoIcon,
} from "@/components/custom-icons";

type SceneMeta = {
  id: string;
  step: string;
  title: string;
  caption: string;
};

const SCENES: SceneMeta[] = [
  {
    id: "scene-1",
    step: "01",
    title: "Copy your address",
    caption: "Copy your unique personal Apply Radar forwarding address from Settings.",
  },
  {
    id: "scene-2",
    step: "02",
    title: "Add in Gmail",
    caption: "Open Gmail Settings → Forwarding & POP/IMAP and paste your radar address.",
  },
  {
    id: "scene-3",
    step: "03",
    title: "Confirm code",
    caption: "Gmail sends a confirmation email straight to Apply Radar—click Confirm or enter the 9-digit code.",
  },
  {
    id: "scene-4",
    step: "04",
    title: "Auto-tracked",
    caption: "Every job reply, interview invite, or offer is parsed and tracked automatically.",
  },
];

export function EmailSetup3DVideo({
  alias,
  compact = false,
}: {
  alias?: string;
  compact?: boolean;
}) {
  const displayAlias = alias || "alex+9f4c2a1b@eialkaegra.resend.app";
  const rootRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [playing, setPlaying] = useState(true);
  const [activeScene, setActiveScene] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const container = rootRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const ctx = gsap.context(() => {
      // Ambient 3D radar grid subtle float
      if (!prefersReducedMotion) {
        gsap.to(".radar-3d-floor", {
          backgroundPosition: "0px 48px",
          duration: 6,
          repeat: -1,
          ease: "none",
        });
        gsap.to(".radar-3d-orb-a", {
          x: 24,
          y: -14,
          duration: 5.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to(".radar-3d-orb-b", {
          x: -20,
          y: 16,
          duration: 6.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      const sceneEls = [
        ".stage-scene-1",
        ".stage-scene-2",
        ".stage-scene-3",
        ".stage-scene-4",
      ];

      // Initial hidden 3D state for all scenes
      gsap.set(sceneEls, {
        autoAlpha: 0,
        rotateY: 28,
        rotateX: 12,
        z: -140,
        scale: 0.88,
      });

      const tl = gsap.timeline({
        repeat: -1,
        defaults: { ease: "power3.out" },
        onUpdate: () => {
          const total = tl.duration();
          const current = tl.time();
          setProgress(total > 0 ? Math.min(100, (current / total) * 100) : 0);
          const labels = ["scene-1", "scene-2", "scene-3", "scene-4"];
          let idx = 0;
          for (let i = 0; i < labels.length; i++) {
            const labelTime = tl.labels[labels[i]] ?? 0;
            if (current >= labelTime - 0.05) idx = i;
          }
          setActiveScene(idx);
        },
      });

      // --- SCENE 1: Copy unique radar address ---
      tl.addLabel("scene-1")
        .to(".stage-scene-1", {
          autoAlpha: 1,
          rotateY: -10,
          rotateX: 7,
          z: 0,
          scale: 1,
          duration: 0.75,
        })
        .fromTo(
          ".s1-alias-pill",
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45 },
          "-=0.35",
        )
        .to(".s1-copy-btn", {
          scale: 0.92,
          backgroundColor: "#df574b",
          color: "#ffffff",
          duration: 0.22,
          delay: 0.45,
        })
        .to(".s1-copy-btn", { scale: 1.04, duration: 0.2 })
        .fromTo(
          ".s1-copied-toast",
          { y: 10, opacity: 0, scale: 0.9 },
          { y: 0, opacity: 1, scale: 1, duration: 0.35 },
          "-=0.1",
        )
        .to(".stage-scene-1", {
          rotateY: 8,
          rotateX: 4,
          duration: 1.5,
          ease: "sine.inOut",
        })
        .to(".stage-scene-1", {
          autoAlpha: 0,
          rotateY: -32,
          z: -120,
          scale: 0.88,
          duration: 0.55,
          ease: "power2.in",
        });

      // --- SCENE 2: Add forwarding address in Gmail ---
      tl.addLabel("scene-2")
        .to(".stage-scene-2", {
          autoAlpha: 1,
          rotateY: 11,
          rotateX: 8,
          z: 0,
          scale: 1,
          duration: 0.75,
        })
        .fromTo(
          ".s2-typed-alias",
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 1.0, ease: "power1.inOut" },
          "-=0.2",
        )
        .to(".s2-next-btn", {
          scale: 1.06,
          boxShadow: "0 0 24px rgba(238, 130, 121, 0.55)",
          duration: 0.35,
          delay: 0.2,
        })
        .to(".stage-scene-2", {
          rotateY: -7,
          rotateX: 5,
          duration: 1.35,
          ease: "sine.inOut",
        })
        .to(".stage-scene-2", {
          autoAlpha: 0,
          rotateY: -34,
          z: -130,
          scale: 0.88,
          duration: 0.55,
          ease: "power2.in",
        });

      // --- SCENE 3: 3D verification packet beam -> code in Apply Radar ---
      tl.addLabel("scene-3")
        .to(".stage-scene-3", {
          autoAlpha: 1,
          rotateY: -8,
          rotateX: 9,
          z: 0,
          scale: 1,
          duration: 0.7,
        })
        .fromTo(
          ".s3-packet",
          { x: -110, y: 12, scale: 0.75, opacity: 0, rotateZ: -12 },
          { x: 0, y: -10, scale: 1.05, opacity: 1, rotateZ: 0, duration: 0.7, ease: "power2.out" },
          "-=0.2",
        )
        .to(".s3-packet", {
          x: 115,
          y: 4,
          scale: 0.65,
          opacity: 0,
          duration: 0.55,
          ease: "power2.in",
        })
        .fromTo(
          ".s3-code-card",
          { y: 18, opacity: 0, scale: 0.92 },
          { y: 0, opacity: 1, scale: 1, duration: 0.45 },
          "-=0.25",
        )
        .fromTo(
          ".s3-verified-pill",
          { scale: 0.7, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(2)" },
        )
        .to(".stage-scene-3", {
          rotateY: 9,
          rotateX: 4,
          duration: 1.2,
          ease: "sine.inOut",
        })
        .to(".stage-scene-3", {
          autoAlpha: 0,
          rotateY: -30,
          z: -130,
          scale: 0.88,
          duration: 0.55,
          ease: "power2.in",
        });

      // --- SCENE 4: Job email automatically parsed & tracked ---
      tl.addLabel("scene-4")
        .to(".stage-scene-4", {
          autoAlpha: 1,
          rotateY: 9,
          rotateX: 7,
          z: 0,
          scale: 1,
          duration: 0.75,
        })
        .fromTo(
          ".s4-row",
          { x: -18, opacity: 0 },
          { x: 0, opacity: 1, stagger: 0.22, duration: 0.45 },
          "-=0.25",
        )
        .fromTo(
          ".s4-badge-pop",
          { scale: 0.75, opacity: 0 },
          { scale: 1, opacity: 1, stagger: 0.16, duration: 0.38, ease: "back.out(1.8)" },
          "-=0.1",
        )
        .to(".stage-scene-4", {
          rotateY: -8,
          rotateX: 4,
          duration: 1.5,
          ease: "sine.inOut",
        })
        .to(".stage-scene-4", {
          autoAlpha: 0,
          rotateY: -28,
          z: -120,
          scale: 0.88,
          duration: 0.55,
          ease: "power2.in",
        });

      if (prefersReducedMotion) {
        tl.pause(0.8);
        setPlaying(false);
      }

      timelineRef.current = tl;
    }, rootRef);

    return () => {
      ctx.revert();
      timelineRef.current = null;
    };
  }, []);

  function togglePlay() {
    const tl = timelineRef.current;
    if (!tl) return;
    if (tl.paused()) {
      tl.play();
      setPlaying(true);
    } else {
      tl.pause();
      setPlaying(false);
    }
  }

  function replay() {
    const tl = timelineRef.current;
    if (!tl) return;
    tl.restart();
    setPlaying(true);
  }

  function jumpToScene(index: number) {
    const tl = timelineRef.current;
    if (!tl) return;
    const label = SCENES[index]?.id;
    if (!label) return;
    tl.seek(label);
    tl.play();
    setActiveScene(index);
    setPlaying(true);
  }

  const currentScene = SCENES[activeScene] ?? SCENES[0];

  return (
    <section
      ref={rootRef}
      className={`video-3d-shell ${compact ? "video-3d-compact" : ""}`}
      aria-label="Interactive 3D guide: how to connect your email to Apply Radar"
    >
      <div className="video-3d-header">
        <div className="video-3d-kicker">
          <Sparkles size={13} />
          <span>3D INTERACTIVE WALKTHROUGH · 18 SEC</span>
        </div>
        <div className="video-3d-controls">
          <button
            type="button"
            className="video-3d-btn"
            onClick={togglePlay}
            aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            <span>{playing ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            className="video-3d-btn"
            onClick={replay}
            aria-label="Replay walkthrough"
          >
            <RotateCcw size={13} />
            <span>Replay</span>
          </button>
        </div>
      </div>

      <div className="video-3d-viewport">
        <div className="radar-3d-orb radar-3d-orb-a" />
        <div className="radar-3d-orb radar-3d-orb-b" />
        <div className="radar-3d-floor" />

        <div className="video-3d-camera">
          {/* Scene 1: Copy unique radar address */}
          <div className="stage-scene stage-scene-1">
            <div className="card-3d-glass">
              <div className="card-3d-top">
                <span className="card-3d-brand">
                  <RadarLogoIcon size={16} /> Apply Radar · Settings
                </span>
                <span className="card-3d-chip">STEP 01</span>
              </div>
              <div className="card-3d-title">Your Personal Radar Address</div>
              <div className="s1-alias-pill">
                <EmailForwardIcon size={15} />
                <code>{displayAlias}</code>
                <span className="s1-copy-btn">Copy</span>
              </div>
              <div className="s1-copied-toast">✓ Copied to clipboard</div>
            </div>
          </div>

          {/* Scene 2: Gmail Forwarding Settings */}
          <div className="stage-scene stage-scene-2">
            <div className="card-3d-glass card-3d-gmail">
              <div className="card-3d-top">
                <span className="card-3d-brand">
                  <GmailBadgeIcon size={17} /> Gmail · Forwarding &amp; POP/IMAP
                </span>
                <span className="card-3d-chip">STEP 02</span>
              </div>
              <div className="card-3d-title">Add a forwarding address</div>
              <div className="s2-input-mock">
                <span className="s2-typed-alias">{displayAlias}</span>
              </div>
              <div className="s2-footer">
                <span className="s2-hint">Create a filter for job emails or forward all</span>
                <span className="s2-next-btn">Next →</span>
              </div>
            </div>
          </div>

          {/* Scene 3: Verification beam + 9-digit code */}
          <div className="stage-scene stage-scene-3">
            <div className="card-3d-glass">
              <div className="card-3d-top">
                <span className="card-3d-brand">
                  <RadarLogoIcon size={16} /> Instant Gmail Verification
                </span>
                <span className="card-3d-chip">STEP 03</span>
              </div>
              <div className="s3-bridge">
                <span className="s3-node">
                  <GmailBadgeIcon size={18} />
                </span>
                <span className="s3-beam">
                  <span className="s3-packet">✉</span>
                </span>
                <span className="s3-node s3-node-radar">
                  <RadarLogoIcon size={18} />
                </span>
              </div>
              <div className="s3-code-card">
                <div>
                  <small>GOOGLE FORWARDING CODE</small>
                  <strong>849 210 673</strong>
                </div>
                <span className="s3-verified-pill">✓ Confirm Link Ready</span>
              </div>
            </div>
          </div>

          {/* Scene 4: Automatic application tracking */}
          <div className="stage-scene stage-scene-4">
            <div className="card-3d-glass">
              <div className="card-3d-top">
                <span className="card-3d-brand">
                  <InterviewSparkIcon size={16} /> Live Automatic Tracker
                </span>
                <span className="card-3d-chip card-3d-chip-green">LIVE</span>
              </div>
              <div className="s4-row">
                <span className="s4-avatar">S</span>
                <div className="s4-copy">
                  <strong>Stripe · Frontend Engineer</strong>
                  <small>Parsed from forwarded invite email</small>
                </div>
                <span className="s4-status-interview">Interview</span>
              </div>
              <div className="s4-row s4-row-sub">
                <span className="s4-badge-pop">✓ 14-day follow-up synced</span>
                <span className="s4-badge-pop s4-badge-green">★ Interview Prep Ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="video-3d-progress-track" aria-hidden="true">
        <div
          className="video-3d-progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="video-3d-caption">
        <span className="video-3d-step-badge">{currentScene.step}</span>
        <p>{currentScene.caption}</p>
      </div>

      <div className="video-3d-chapters" role="tablist" aria-label="Walkthrough steps">
        {SCENES.map((scene, index) => (
          <button
            key={scene.id}
            type="button"
            role="tab"
            aria-selected={activeScene === index}
            className={`video-3d-chapter ${activeScene === index ? "active" : ""}`}
            onClick={() => jumpToScene(index)}
          >
            <span>{scene.step}</span>
            <strong>{scene.title}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
