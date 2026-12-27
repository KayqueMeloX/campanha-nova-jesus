import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  VTURB_RESUME_AFTER_SECONDS,
  VTURB_SEEK_KEYS,
  VTURB_SEEK_TOLERANCE_SECONDS,
  clearVturbProgress,
  readVturbProgress,
  shouldOfferVturbResume,
  vturbFakeProgressPercent,
  writeVturbProgress,
} from "@/lib/vturb-vsl";

export interface VturbVslPlayerProps {
  src: string;
  poster?: string;
  /** When set, real watched time is saved here for the returning-visitor resume prompt. */
  storageKey?: string;
  resumeAfterSeconds?: number;
  /** Fires only during real unmuted playback, never during the muted autoplay preview. */
  onRealProgress?: (seconds: number) => void;
  onError?: () => void;
  onEnded?: () => void;
}

type PlayerMode = "preview" | "resume" | "playing" | "paused" | "ended";

function playSafe(video: HTMLVideoElement): void {
  try {
    const play = video.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  } catch {
    /* Autoplay or a detached element must never break the page. */
  }
}

/**
 * Classic VTurb-style VSL player: muted looping preview, pulsing unmute card,
 * fake progress, anti-seek, pause overlay, and a returning-visitor resume prompt.
 */
export function VturbVslPlayer({
  src,
  poster,
  storageKey,
  resumeAfterSeconds = VTURB_RESUME_AFTER_SECONDS,
  onRealProgress,
  onError,
  onEnded,
}: VturbVslPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const watchedTime = useRef(0);
  const allowSeek = useRef(false);
  const realPlayback = useRef(false);
  const modeRef = useRef<PlayerMode>("preview");
  const [mode, setMode] = useState<PlayerMode>("preview");
  const [resumeAt, setResumeAt] = useState(0);
  const [pct, setPct] = useState(0);

  const setPlayerMode = (next: PlayerMode) => {
    modeRef.current = next;
    setMode(next);
  };

  useEffect(() => {
    if (!storageKey) return;
    const saved = readVturbProgress(storageKey);
    if (!shouldOfferVturbResume(saved, resumeAfterSeconds) || !saved) return;
    setResumeAt(saved.seconds);
    setPlayerMode("resume");
  }, [resumeAfterSeconds, storageKey]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playbackRate = 1;
    playSafe(video);
  }, [src]);

  const rememberWatched = (video: HTMLVideoElement) => {
    if (video.seeking) return;
    if (video.currentTime + VTURB_SEEK_TOLERANCE_SECONDS >= watchedTime.current) {
      watchedTime.current = Math.max(watchedTime.current, video.currentTime);
    }
  };

  const lockSeek = (video: HTMLVideoElement) => {
    if (allowSeek.current || !realPlayback.current) return;
    const allowed = watchedTime.current;
    if (
      video.currentTime > allowed + VTURB_SEEK_TOLERANCE_SECONDS ||
      video.currentTime + VTURB_SEEK_TOLERANCE_SECONDS < allowed
    ) {
      video.currentTime = allowed;
    }
  };

  const persistProgress = (video: HTMLVideoElement) => {
    if (!storageKey || !realPlayback.current) return;
    writeVturbProgress(storageKey, video.currentTime, video.duration);
  };

  const startRealPlayback = (fromSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const startAt = Number.isFinite(fromSeconds) && fromSeconds > 0 ? fromSeconds : 0;
    const applyStart = () => {
      allowSeek.current = true;
      try {
        video.currentTime = startAt;
      } catch {
        /* Some browsers reject seeks before metadata is ready. */
      }
      watchedTime.current = startAt;
      allowSeek.current = false;
      setPct(vturbFakeProgressPercent(startAt, video.duration));
    };
    realPlayback.current = true;
    video.loop = false;
    video.muted = false;
    video.playbackRate = 1;
    applyStart();
    if (video.readyState < 1) {
      video.addEventListener("loadedmetadata", applyStart, { once: true });
    }
    setPlayerMode("playing");
    try {
      const play = video.play();
      if (play && typeof play.catch === "function") {
        play.catch(() => {
          video.pause();
          setPlayerMode("paused");
        });
      }
    } catch {
      setPlayerMode("paused");
    }
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || !realPlayback.current) return;
    if (video.paused) {
      playSafe(video);
      setPlayerMode("playing");
    } else {
      video.pause();
      persistProgress(video);
      setPlayerMode("paused");
    }
  };

  const onPreviewActivate = () => {
    if (modeRef.current === "resume") return;
    startRealPlayback(0);
  };

  const onVideoClick = () => {
    const current = modeRef.current;
    if (current === "preview") {
      startRealPlayback(0);
      return;
    }
    if (current === "playing" || current === "paused") togglePlayback();
  };

  const blockSeekKeys = (event: KeyboardEvent<HTMLVideoElement>) => {
    if (VTURB_SEEK_KEYS.has(event.key)) event.preventDefault();
  };

  const blockContextMenu = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
  };

  const previewing = mode === "preview" || mode === "resume";
  const showProgress = mode === "playing" || mode === "paused" || mode === "ended";

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#0d1730]"
      onContextMenu={blockContextMenu}
    >
      <style>{`
        @keyframes vturbCardPulse {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(184, 136, 18, 0.55); }
          50% { transform: scale(1.045); box-shadow: 0 0 28px 6px rgba(184, 136, 18, 0.35); }
        }
        @keyframes vturbSpeakerPulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.14); opacity: 0.82; }
        }
      `}</style>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay
        muted={previewing}
        loop={previewing}
        playsInline
        preload="auto"
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload noplaybackrate noremoteplayback"
        tabIndex={0}
        onContextMenu={blockContextMenu}
        onClick={onVideoClick}
        onKeyDown={blockSeekKeys}
        onSeeking={(event) => lockSeek(event.currentTarget)}
        onSeeked={(event) => lockSeek(event.currentTarget)}
        onRateChange={(event) => {
          if (event.currentTarget.playbackRate !== 1) event.currentTarget.playbackRate = 1;
        }}
        onPlay={() => {
          if (realPlayback.current) setPlayerMode("playing");
        }}
        onPause={() => {
          if (realPlayback.current && modeRef.current !== "ended") setPlayerMode("paused");
        }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          if (!realPlayback.current) return;
          rememberWatched(video);
          onRealProgress?.(video.currentTime);
          setPct(vturbFakeProgressPercent(video.currentTime, video.duration));
          persistProgress(video);
        }}
        onEnded={() => {
          if (!realPlayback.current) return;
          if (storageKey) clearVturbProgress(storageKey);
          setPlayerMode("ended");
          onEnded?.();
        }}
        onError={() => {
          onError?.();
        }}
        className="h-full w-full cursor-pointer object-cover"
      />

      {mode === "preview" && (
        <button
          type="button"
          onClick={onPreviewActivate}
          aria-label="Your video has already started. Click to listen"
          className="absolute inset-0 z-10 flex items-center justify-center bg-[#0d1730]/35 p-4"
        >
          <span
            className="flex max-w-[280px] flex-col items-center gap-2 rounded-2xl bg-[#b88812] px-6 py-5 text-center font-bold text-[#fffaf0] shadow-[0_12px_40px_rgba(13,23,48,0.45)]"
            style={{ animation: "vturbCardPulse 1.4s ease-in-out infinite" }}
          >
            <span className="text-sm leading-snug sm:text-base">
              Your video has already started
            </span>
            <svg
              viewBox="0 0 24 24"
              className="h-12 w-12"
              fill="currentColor"
              aria-hidden="true"
              style={{ animation: "vturbSpeakerPulse 1.1s ease-in-out infinite" }}
            >
              <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
            </svg>
            <span className="text-sm leading-snug sm:text-base">Click to listen</span>
          </span>
        </button>
      )}

      {mode === "resume" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0d1730]/55 p-4">
          <div className="flex w-full max-w-[320px] flex-col items-center gap-3 rounded-2xl border-2 border-[#b88812] bg-[#0d1730] px-5 py-5 text-center shadow-[0_16px_40px_rgba(13,23,48,0.5)]">
            <p className="text-base font-bold text-[#fffaf0]">You already started this video</p>
            <p className="text-sm text-[#fffaf0]/80">
              Pick up where you left off, or watch it again from the beginning.
            </p>
            <button
              type="button"
              onClick={() => startRealPlayback(resumeAt)}
              className="w-full rounded-xl bg-[#b88812] px-4 py-3 text-sm font-bold text-[#fffaf0] shadow-lg"
            >
              Continue watching
            </button>
            <button
              type="button"
              onClick={() => startRealPlayback(0)}
              className="w-full rounded-xl border-2 border-[#b88812] bg-transparent px-4 py-3 text-sm font-bold text-[#fffaf0]"
            >
              Watch from the beginning
            </button>
          </div>
        </div>
      )}

      {mode === "paused" && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label="Video paused. Click to continue watching"
          className="absolute inset-0 z-10 flex items-center justify-center bg-[#0d1730]/45 p-4"
        >
          <span className="flex max-w-[280px] flex-col items-center gap-3 rounded-2xl bg-[#0d1730]/90 px-6 py-5 text-center shadow-[0_12px_40px_rgba(13,23,48,0.45)]">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#b88812] text-[#fffaf0] shadow-[0_0_24px_rgba(184,136,18,0.55)]">
              <svg viewBox="0 0 24 24" className="h-9 w-9" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="text-base font-bold text-[#fffaf0]">Video paused</span>
            <span className="text-sm text-[#fffaf0]/85">Click to continue watching</span>
          </span>
        </button>
      )}

      {showProgress && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1.5 bg-[#fffaf0]/25"
          aria-hidden="true"
          data-testid="vturb-progress"
        >
          <div
            className="h-full bg-[#b88812] transition-[width] duration-300 ease-linear"
            style={{ width: `${pct}%` }}
            data-testid="vturb-progress-fill"
          />
        </div>
      )}
    </div>
  );
}
