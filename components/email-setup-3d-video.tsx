"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  Check,
  LoaderCircle,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { WALKTHROUGH_SCENES } from "@/lib/tts";
import { GmailBadgeIcon, RadarLogoIcon } from "@/components/custom-icons";

// Soft ambient electric-piano pad using Web Audio API (mirrors calm editorial films)
class AmbientPad {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private chordIndex = 0;
  private readonly chords = [
    [220, 261.63, 329.63, 392], // Am7
    [174.61, 220, 261.63, 329.63], // Fmaj7
    [130.81, 196, 246.94, 329.63], // Cmaj7
    [196, 246.94, 293.66, 392], // G
  ];

  start() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.035;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    if (this.timer !== null) return;
    const playChord = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const notes = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex += 1;
      for (const freq of notes) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.22, now + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 4.5);
      }
    };
    playChord();
    this.timer = window.setInterval(playChord, 4200);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.ctx.state === "running") {
      void this.ctx.suspend();
    }
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export function EmailSetup3DVideo({
  alias,
  compact = false,
  autoStart = false,
}: {
  alias?: string;
  compact?: boolean;
  autoStart?: boolean;
}) {
  const displayAlias = alias || "alex+9f4c2a1b@eialkaegra.resend.app";
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<number, string>>(new Map());
  const advanceTimerRef = useRef<number | null>(null);
  const ambientRef = useRef<AmbientPad | null>(null);
  const playTokenRef = useRef(0);

  const [started, setStarted] = useState(autoStart);
  const [playing, setPlaying] = useState(autoStart);
  const [activeScene, setActiveScene] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [loadingAudio, setLoadingAudio] = useState(false);

  const clearTimers = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
    }
  }, []);

  const fetchSceneAudioUrl = useCallback(async (index: number): Promise<string | null> => {
    const cached = audioCacheRef.current.get(index);
    if (cached) return cached;
    try {
      const response = await fetch(`/api/tts/walkthrough?scene=${index}`);
      if (!response.ok) return null;
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      audioCacheRef.current.set(index, url);
      return url;
    } catch {
      return null;
    }
  }, []);

  // Ambient floating 3D clay spheres (VeriScan style)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.to(".clay-sphere-1", {
        y: -14,
        x: 8,
        duration: 4.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".clay-sphere-2", {
        y: 12,
        x: -10,
        duration: 5.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".clay-sphere-3", {
        y: -10,
        x: -6,
        duration: 4.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".clay-sphere-4", {
        y: 10,
        x: 7,
        duration: 6.0,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, stageRef);

    return () => ctx.revert();
  }, []);

  // Animate the currently active scene with GSAP
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    sceneTimelineRef.current?.kill();

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // Editorial headline unblur (VeriScan signature reveal)
      tl.fromTo(
        ".film-headline",
        { opacity: 0, y: 12, filter: "blur(8px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9 },
      );

      if (activeScene === 0) {
        tl.fromTo(
          ".film-hero-sphere",
          { scale: 0.78, y: 24, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 0.85 },
          "-=0.6",
        )
          .fromTo(
            ".film-orbit-ring",
            { scaleX: 0.4, opacity: 0 },
            { scaleX: 1, opacity: 1, duration: 0.75 },
            "-=0.4",
          )
          .fromTo(
            ".film-s1-card",
            { y: 24, opacity: 0, rotateX: 14 },
            { y: 0, opacity: 1, rotateX: 0, duration: 0.7 },
            "-=0.35",
          )
          .to(".film-s1-copy", {
            scale: 0.92,
            backgroundColor: "#c85a32",
            color: "#ffffff",
            duration: 0.25,
            delay: 0.8,
          })
          .to(".film-s1-copy", { scale: 1, duration: 0.2 })
          .fromTo(
            ".film-s1-toast",
            { y: 8, opacity: 0, scale: 0.92 },
            { y: 0, opacity: 1, scale: 1, duration: 0.4 },
            "-=0.1",
          );
      } else if (activeScene === 1) {
        tl.fromTo(
          ".film-gmail-window",
          { y: 26, opacity: 0, rotateY: -10 },
          { y: 0, opacity: 1, rotateY: 0, duration: 0.8 },
          "-=0.55",
        )
          .fromTo(
            ".film-gmail-crumb",
            { opacity: 0, x: -8 },
            { opacity: 1, x: 0, stagger: 0.25, duration: 0.35 },
            "-=0.3",
          )
          .fromTo(
            ".film-gmail-typed",
            { clipPath: "inset(0 100% 0 0)" },
            { clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "power1.inOut" },
            "+=0.15",
          )
          .to(".film-gmail-next", {
            scale: 1.07,
            boxShadow: "0 0 0 6px rgba(200, 90, 50, 0.2)",
            duration: 0.35,
            delay: 0.3,
          });
      } else if (activeScene === 2) {
        tl.fromTo(
          ".film-xray-envelope",
          { y: 20, opacity: 0, scale: 0.94 },
          { y: 0, opacity: 1, scale: 1, duration: 0.75 },
          "-=0.55",
        )
          .fromTo(
            ".film-scan-ring",
            { y: -62, opacity: 0 },
            { y: -62, opacity: 1, duration: 0.3 },
          )
          .to(".film-scan-ring", {
            y: 66,
            duration: 1.9,
            ease: "sine.inOut",
          })
          .fromTo(
            ".film-xray-reveal",
            { opacity: 0, scale: 0.92 },
            { opacity: 1, scale: 1, duration: 0.6 },
            "-=1.25",
          )
          .fromTo(
            ".film-code-pill",
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, stagger: 0.2, duration: 0.45 },
            "-=0.4",
          );
      } else if (activeScene === 3) {
        tl.fromTo(
          ".film-hub-core",
          { scale: 0.7, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.65, ease: "back.out(1.6)" },
          "-=0.5",
        )
          .fromTo(
            ".film-node-line",
            { scaleX: 0, opacity: 0 },
            { scaleX: 1, opacity: 1, stagger: 0.12, duration: 0.45 },
            "-=0.25",
          )
          .fromTo(
            ".film-keyword-pill",
            { y: 12, opacity: 0, scale: 0.88 },
            { y: 0, opacity: 1, scale: 1, stagger: 0.14, duration: 0.4 },
            "-=0.2",
          )
          .fromTo(
            ".film-privacy-note",
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.45 },
            "+=0.25",
          );
      } else if (activeScene === 4) {
        tl.fromTo(
          ".film-final-card",
          { y: 22, opacity: 0, scale: 0.94 },
          { y: 0, opacity: 1, scale: 1, duration: 0.75 },
          "-=0.5",
        )
          .fromTo(
            ".film-final-pill",
            { y: 10, opacity: 0, scale: 0.9 },
            { y: 0, opacity: 1, scale: 1, stagger: 0.18, duration: 0.4 },
            "-=0.2",
          )
          .fromTo(
            ".film-outro-signoff",
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.6 },
            "+=0.45",
          );
      }

      sceneTimelineRef.current = tl;
    }, stageRef);

    return () => {
      ctx.revert();
      sceneTimelineRef.current = null;
    };
  }, [activeScene]);

  // Orchestrate voiceover narration + automatic scene progression
  useEffect(() => {
    if (!started || !playing) {
      clearTimers();
      ambientRef.current?.stop();
      return;
    }

    const token = ++playTokenRef.current;
    const scene = WALKTHROUGH_SCENES[activeScene];

    if (musicEnabled) {
      if (!ambientRef.current) ambientRef.current = new AmbientPad();
      ambientRef.current.start();
    } else {
      ambientRef.current?.stop();
    }

    const scheduleNext = (delayMs: number) => {
      advanceTimerRef.current = window.setTimeout(() => {
        if (playTokenRef.current !== token) return;
        setActiveScene((curr) => (curr + 1) % WALKTHROUGH_SCENES.length);
      }, delayMs);
    };

    if (!voiceEnabled) {
      scheduleNext(scene.fallbackDurationMs);
      return () => clearTimers();
    }

    // Pre-fetch next scene narration in background for seamless transitions
    const nextIndex = (activeScene + 1) % WALKTHROUGH_SCENES.length;
    void fetchSceneAudioUrl(nextIndex);

    void (async () => {
      if (!audioCacheRef.current.has(activeScene)) setLoadingAudio(true);
      const url = await fetchSceneAudioUrl(activeScene);
      if (playTokenRef.current !== token) return;
      setLoadingAudio(false);
      if (!url) {
        scheduleNext(scene.fallbackDurationMs);
        return;
      }
      const audio = audioElRef.current ?? new Audio();
      audioElRef.current = audio;
      audio.src = url;
      audio.onended = () => {
        if (playTokenRef.current !== token) return;
        scheduleNext(950);
      };
      audio.onerror = () => {
        if (playTokenRef.current !== token) return;
        scheduleNext(scene.fallbackDurationMs);
      };
      void audio.play().catch(() => {
        scheduleNext(scene.fallbackDurationMs);
      });
    })();

    return () => clearTimers();
  }, [
    activeScene,
    started,
    playing,
    voiceEnabled,
    musicEnabled,
    clearTimers,
    fetchSceneAudioUrl,
  ]);

  // Clean up object URLs & Web Audio on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      clearTimers();
      ambientRef.current?.dispose();
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
    };
  }, [clearTimers]);

  function startFilm() {
    setStarted(true);
    setPlaying(true);
    setActiveScene(0);
  }

  function togglePlay() {
    if (!started) {
      startFilm();
      return;
    }
    setPlaying((p) => !p);
  }

  function replay() {
    setStarted(true);
    setActiveScene(0);
    setPlaying(true);
  }

  function selectScene(index: number) {
    setStarted(true);
    setActiveScene(index);
    setPlaying(true);
  }

  const currentScene = WALKTHROUGH_SCENES[activeScene] ?? WALKTHROUGH_SCENES[0];
  const progressPercent = ((activeScene + 1) / WALKTHROUGH_SCENES.length) * 100;

  return (
    <section
      ref={stageRef}
      className={`film-shell ${compact ? "film-shell-compact" : ""}`}
      aria-label="Animated email forwarding explainer video with voiceover"
    >
      <div className="film-toolbar">
        <div className="film-toolbar-title">
          <span className="live-dot" />
          <span>GUIDED EXPLAINER FILM · 5 STEPS</span>
          {loadingAudio && voiceEnabled && playing && (
            <span className="film-audio-badge">
              <LoaderCircle size={12} className="spin" /> Loading narration…
            </span>
          )}
        </div>
        <div className="film-toolbar-actions">
          <button
            type="button"
            className={`film-ctrl-btn ${voiceEnabled ? "is-on" : ""}`}
            onClick={() => setVoiceEnabled((v) => !v)}
            aria-label={voiceEnabled ? "Mute voiceover" : "Enable voiceover"}
            title={voiceEnabled ? "Mute Gemini voiceover" : "Enable Gemini voiceover"}
          >
            {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>Voice</span>
          </button>
          <button
            type="button"
            className={`film-ctrl-btn ${musicEnabled ? "is-on" : ""}`}
            onClick={() => setMusicEnabled((m) => !m)}
            aria-label={musicEnabled ? "Mute ambient pad" : "Enable ambient pad"}
            title="Toggle soft background pad"
          >
            <Music size={14} />
            <span>Pad</span>
          </button>
          <button
            type="button"
            className="film-ctrl-btn"
            onClick={togglePlay}
            aria-label={playing ? "Pause film" : "Play film"}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            <span>{playing ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            className="film-ctrl-btn"
            onClick={replay}
            aria-label="Replay film"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Warm Editorial Matte Clay Stage (VeriScan inspired) */}
      <div className="film-stage">
        {/* Matte 3D clay spheres with soft ground shadows */}
        <span className="clay-sphere clay-sphere-1" aria-hidden="true" />
        <span className="clay-sphere clay-sphere-2" aria-hidden="true" />
        <span className="clay-sphere clay-sphere-3" aria-hidden="true" />
        <span className="clay-sphere clay-sphere-4" aria-hidden="true" />

        <div className="film-brand-top">
          <span className="film-brand-dot">
            <RadarLogoIcon size={13} />
          </span>
          <span>Apply Radar</span>
        </div>

        <h3 className="film-headline" key={currentScene.id}>
          {currentScene.headlineStart}{" "}
          <em>{currentScene.headlineEmphasis}</em>
        </h3>

        <div className="film-canvas" key={`canvas-${currentScene.id}`}>
          {activeScene === 0 && (
            <div className="film-scene-1">
              <div className="film-hero-sphere">
                <span className="film-orbit-ring" />
              </div>
              <div className="film-s1-card">
                <small>YOUR FORWARDING ADDRESS</small>
                <div className="film-s1-row">
                  <code>{displayAlias}</code>
                  <span className="film-s1-copy">Copy</span>
                </div>
                <div className="film-s1-toast">
                  <Check size={11} /> Copied to clipboard
                </div>
              </div>
            </div>
          )}

          {activeScene === 1 && (
            <div className="film-gmail-window">
              <div className="film-gmail-bar">
                <GmailBadgeIcon size={17} />
                <span>Gmail</span>
                <span className="film-gmail-crumb">Settings</span>
                <span className="film-gmail-crumb">See all settings</span>
                <span className="film-gmail-crumb film-gmail-crumb-active">
                  Forwarding &amp; POP/IMAP
                </span>
              </div>
              <div className="film-gmail-body">
                <span className="film-gmail-label">Add a forwarding address</span>
                <div className="film-gmail-input">
                  <span className="film-gmail-typed">{displayAlias}</span>
                </div>
                <div className="film-gmail-footer">
                  <small>Verify ownership with one click</small>
                  <span className="film-gmail-next">Next → Proceed</span>
                </div>
              </div>
            </div>
          )}

          {activeScene === 2 && (
            <div className="film-scene-3">
              <div className="film-xray-envelope">
                <span className="film-scan-ring" aria-hidden="true" />
                <div className="film-xray-head">
                  <span>forwarding-noreply@google.com</span>
                  <small>Scanned by Apply Radar</small>
                </div>
                <div className="film-xray-reveal">
                  <div className="film-code-pill">
                    <small>9-DIGIT CODE</small>
                    <strong>849 210 673</strong>
                  </div>
                  <div className="film-code-pill film-code-pill-sage">
                    <Check size={13} /> Confirm link ready in Settings
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeScene === 3 && (
            <div className="film-scene-4">
              <div className="film-node-graph">
                <div className="film-hub-core">
                  <RadarLogoIcon size={22} />
                  <span>Filter</span>
                </div>
                <div className="film-node-rays">
                  <span className="film-node-line" />
                  <span className="film-node-line" />
                  <span className="film-node-line" />
                  <span className="film-node-line" />
                </div>
                <div className="film-keywords-row">
                  <span className="film-keyword-pill">application</span>
                  <span className="film-keyword-pill">interview</span>
                  <span className="film-keyword-pill">offer</span>
                  <span className="film-keyword-pill">careers</span>
                </div>
              </div>
              <p className="film-privacy-note">
                <Check size={13} /> Personal emails stay untouched in your inbox
              </p>
            </div>
          )}

          {activeScene === 4 && (
            <div className="film-scene-5">
              <div className="film-final-card">
                <div className="film-final-top">
                  <span className="film-final-avatar">S</span>
                  <div>
                    <strong>Stripe</strong>
                    <small>Frontend Engineer · Forwarded invite</small>
                  </div>
                  <span className="film-final-status">Interview</span>
                </div>
                <div className="film-final-pills">
                  <span className="film-final-pill">
                    <Check size={12} /> Stage synced
                  </span>
                  <span className="film-final-pill">
                    <Check size={12} /> 14-day nudge set
                  </span>
                  <span className="film-final-pill film-final-pill-sage">
                    <Check size={12} /> Interview brief ready
                  </span>
                </div>
              </div>
              <div className="film-outro-signoff">
                Clarity, <em>for every step ahead.</em>
              </div>
            </div>
          )}
        </div>

        {/* Click-to-Play overlay on initial load so Gemini TTS voiceover & ambient pad start smoothly */}
        {!started && (
          <div className="film-start-overlay">
            <button
              type="button"
              className="film-play-hero-btn"
              onClick={startFilm}
            >
              <Play size={18} />
              <span>Play narrated walkthrough (42s)</span>
            </button>
            <small>Includes Gemini voiceover &amp; step-by-step captions</small>
          </div>
        )}
      </div>

      <div className="film-progress-track" aria-hidden="true">
        <div
          className="film-progress-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="film-subtitle-bar">
        <span className="film-step-pill">{currentScene.step}</span>
        <p>{currentScene.subtitle}</p>
      </div>

      <div className="film-chapters" role="tablist" aria-label="Walkthrough steps">
        {WALKTHROUGH_SCENES.map((scene, idx) => (
          <button
            key={scene.id}
            type="button"
            role="tab"
            aria-selected={activeScene === idx}
            className={`film-chapter ${activeScene === idx ? "active" : ""}`}
            onClick={() => selectScene(idx)}
          >
            <span>{scene.step}</span>
            <strong>{scene.label}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
