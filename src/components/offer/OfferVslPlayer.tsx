import { useEffect, useRef, useState } from "react";

import { OFFER_VSL_TIME_KEY } from "@/config/offer-vsl";

export interface OfferVslPlayerProps {
  src: string;
  poster?: string | undefined;
  /** Called on every time update with the current second. */
  onProgress?: (seconds: number) => void;
}

function readSavedTime(): number {
  if (typeof window === "undefined") return 0;
  try {
    const value = Number(localStorage.getItem(OFFER_VSL_TIME_KEY));
    return Number.isFinite(value) && value > 1 ? value : 0;
  } catch {
    return 0;
  }
}

function writeSavedTime(seconds: number): void {
  try {
    localStorage.setItem(OFFER_VSL_TIME_KEY, String(Math.floor(seconds)));
  } catch {
    /* Private mode can reject storage. Playback still works. */
  }
}

/**
 * VTurb-style sales video copied from jeus-cristo `src/components/upsell/VslPlayer.tsx`:
 * autoplays muted, no native controls, no seek, a big "click to listen" overlay,
 * and a fast-start fake progress bar. A returning visit continues from the saved
 * second instead of restarting. Playback requests metadata only.
 */
export function OfferVslPlayer({ src, poster, onProgress }: OfferVslPlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const clock = useRef(0);
  const lockSeek = useRef(false);
  const snapping = useRef(false);
  const resumed = useRef(false);
  const ignoreNextSeek = useRef(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [pct, setPct] = useState(0);

  const restore = (v: HTMLVideoElement) => {
    if (lockSeek.current) return;
    const saved = readSavedTime();
    if (saved > 1 && Number.isFinite(v.duration) && saved < v.duration - 1) {
      resumed.current = true;
      clock.current = saved;
      if (Math.abs(v.currentTime - saved) > 0.75) v.currentTime = saved;
    } else {
      clock.current = v.currentTime;
    }
    lockSeek.current = true;
  };

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onMeta = () => restore(v);
    v.addEventListener("loadedmetadata", onMeta);
    if (v.readyState >= 1) restore(v);
    v.muted = true;
    const pending = v.play();
    if (pending) pending.catch(() => undefined);
    const save = () => {
      if (v.currentTime > 0.5) writeSavedTime(v.currentTime);
    };
    window.addEventListener("pagehide", save);
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      window.removeEventListener("pagehide", save);
    };
  }, []);

  const unmute = () => {
    const v = ref.current;
    if (!v) return;
    // First visit matches the JC player: the click restarts with sound.
    // A saved position means they already left mid-video, so keep that place.
    if (!resumed.current) {
      ignoreNextSeek.current = true;
      clock.current = 0;
      v.currentTime = 0;
    }
    v.muted = false;
    setMuted(false);
    setPaused(false);
    const pending = v.play();
    if (pending) pending.catch(() => undefined);
  };

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      const pending = v.play();
      if (pending) pending.catch(() => undefined);
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <div className="theme-sanctuary relative mx-auto aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-2xl bg-black shadow-2xl">
      <video
        ref={ref}
        src={src}
        poster={poster}
        autoPlay
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback"
        data-testid="offer-vsl"
        onContextMenu={(event) => event.preventDefault()}
        onClick={muted ? unmute : toggle}
        onLoadedMetadata={(event) => restore(event.currentTarget)}
        onSeeking={(event) => {
          const v = event.currentTarget;
          if (ignoreNextSeek.current) {
            ignoreNextSeek.current = false;
            return;
          }
          if (!lockSeek.current || snapping.current) return;
          if (Math.abs(v.currentTime - clock.current) > 1.5) {
            snapping.current = true;
            v.currentTime = clock.current;
            snapping.current = false;
          }
        }}
        onTimeUpdate={(event) => {
          const v = event.currentTarget;
          if (
            lockSeek.current &&
            !snapping.current &&
            !ignoreNextSeek.current &&
            Math.abs(v.currentTime - clock.current) > 1.5
          ) {
            snapping.current = true;
            v.currentTime = clock.current;
            snapping.current = false;
            return;
          }
          clock.current = v.currentTime;
          onProgress?.(v.currentTime);
          if (v.currentTime > 0.5) writeSavedTime(v.currentTime);
          if (v.duration) setPct(Math.sqrt(v.currentTime / v.duration) * 100);
        }}
        onPlay={() => setPaused(false)}
        onPause={() => {
          const v = ref.current;
          if (v && v.currentTime > 0.5) writeSavedTime(v.currentTime);
          setPaused(true);
        }}
        className="h-full w-full cursor-pointer object-cover"
      />
      {muted && (
        <button
          type="button"
          onClick={unmute}
          aria-label="Your video has started. Click to listen with sound"
          className="absolute inset-0 flex items-center justify-center bg-black/45 p-4"
        >
          <span className="flex max-w-[260px] animate-pulse flex-col items-center gap-2 rounded-2xl bg-primary px-5 py-4 font-bold text-primary-foreground shadow-2xl">
            <span className="text-sm">Your video has already started</span>
            <svg viewBox="0 0 24 24" className="h-12 w-12" fill="currentColor" aria-hidden="true">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
            </svg>
            <span className="text-sm">Click to listen</span>
          </span>
        </button>
      )}
      {!muted && paused && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Resume video"
          className="absolute inset-0 flex items-center justify-center bg-black/45"
        >
          <span className="rounded-full bg-primary p-5 text-primary-foreground shadow-2xl">
            <svg viewBox="0 0 24 24" className="h-10 w-10" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-black/40"
        aria-hidden="true"
      >
        <div
          className="h-full bg-primary transition-[width] duration-500 ease-linear"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
