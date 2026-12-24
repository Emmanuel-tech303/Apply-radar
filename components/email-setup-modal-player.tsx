"use client";

import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { RadarLogoIcon } from "@/components/custom-icons";

type Chapter = {
  id: string;
  step: string;
  title: string;
  caption: string;
  startSec: number;
  endSec: number;
};

type ChapterManifest = {
  totalDurationSec: number;
  scenes: Chapter[];
};

const DEFAULT_CHAPTERS: Chapter[] = [
  { id: "copy-address", step: "01", title: "Copy your address", caption: "Copy your private forwarding address in Email & Setup.", startSec: 0, endSec: 9 },
  { id: "gmail-settings", step: "02", title: "Open Gmail settings", caption: "Click the gear icon in Gmail, then See all settings.", startSec: 9, endSec: 17 },
  { id: "add-forwarding", step: "03", title: "Add forwarding address", caption: "Open Forwarding & POP/IMAP and paste your Apply Radar address.", startSec: 17, endSec: 27 },
  { id: "confirm-code", step: "04", title: "Confirm in Apply Radar", caption: "Click Confirm when Google's verification arrives in Apply Radar.", startSec: 27, endSec: 36 },
  { id: "filter-job-mail", step: "05", title: "Filter job emails", caption: "Forward only job keywords so personal mail stays private.", startSec: 36, endSec: 47 },
  { id: "auto-tracked", step: "06", title: "Auto-tracking live", caption: "Recruiter replies automatically update your tracker and prep brief.", startSec: 47, endSec: 58 },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function EmailSetupModalPlayer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [chapters, setChapters] = useState<Chapter[]>(DEFAULT_CHAPTERS);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    fetch("/videos/connect-email-chapters.json")
      .then((res) => (res.ok ? (res.json() as Promise<ChapterManifest>) : null))
      .then((data) => {
        if (data?.scenes?.length) setChapters(data.scenes);
      })
      .catch(() => {
        /* Fallback to DEFAULT_CHAPTERS */
      });
  }, []);

  // Lock background scroll & support ESC close while modal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => {
        setPlaying(false);
      });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      video?.pause();
    };
  }, [open, onClose]);

  if (!open) return null;

  let activeIndex = 0;
  for (let i = 0; i < chapters.length; i++) {
    if (currentTime >= chapters[i].startSec - 0.15) activeIndex = i;
  }
  const activeChapter = chapters[activeIndex] ?? chapters[0];
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  function restart() {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play();
    setPlaying(true);
  }

  function jumpTo(sec: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = sec;
    void video.play();
    setPlaying(true);
  }

  function scrub(event: React.ChangeEvent<HTMLInputElement>) {
    const video = videoRef.current;
    if (!video) return;
    const next = Number(event.target.value);
    video.currentTime = next;
    setCurrentTime(next);
  }

  function enterFullscreen() {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      void video.requestFullscreen();
    }
  }

  return (
    <div
      className="video-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="video-modal-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-modal-title"
      >
        <header className="video-modal-header">
          <div className="video-modal-title-group">
            <span className="brand-mark video-modal-mark">
              <RadarLogoIcon size={17} />
            </span>
            <div>
              <h2 id="video-modal-title">How to connect Gmail forwarding</h2>
              <p>Step-by-step narrated walkthrough ({formatTime(duration || 55)})</p>
            </div>
          </div>
          <button
            type="button"
            className="video-modal-close"
            onClick={onClose}
            aria-label="Close video walkthrough"
          >
            <X size={18} />
          </button>
        </header>

        <div className="video-modal-stage" onClick={togglePlay}>
          <video
            ref={videoRef}
            className="video-modal-el"
            src="/videos/connect-email-guide.mp4"
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          />
          {!playing && (
            <button
              type="button"
              className="video-modal-play-badge"
              aria-label="Resume video"
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
            >
              <Play size={26} />
            </button>
          )}
        </div>

        <div className="video-modal-controls">
          <div className="video-modal-scrubber">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={scrub}
              aria-label="Seek video timeline"
              style={{
                background: `linear-gradient(90deg, #152922 ${progressPct}%, #e2ddd2 ${progressPct}%)`,
              }}
            />
          </div>

          <div className="video-modal-bar">
            <div className="video-modal-bar-left">
              <button
                type="button"
                className="video-modal-icon-btn"
                onClick={togglePlay}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                type="button"
                className="video-modal-icon-btn"
                onClick={restart}
                aria-label="Replay from start"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="video-modal-icon-btn"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              <span className="video-modal-time">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <span className="video-modal-active-label">
              Step {activeChapter.step} · {activeChapter.title}
            </span>

            <button
              type="button"
              className="video-modal-icon-btn"
              onClick={enterFullscreen}
              aria-label="Fullscreen"
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </div>

        <div className="video-modal-chapters" aria-label="Jump to step">
          {chapters.map((chapter, idx) => (
            <button
              key={chapter.id}
              type="button"
              className={`video-modal-chapter ${idx === activeIndex ? "active" : ""}`}
              onClick={() => jumpTo(chapter.startSec)}
            >
              <span>{chapter.step}</span>
              <strong>{chapter.title}</strong>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
