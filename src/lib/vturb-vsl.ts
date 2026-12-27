/** Ignore tiny currentTime jitter so normal playback is never treated as a seek. */
export const VTURB_SEEK_TOLERANCE_SECONDS = 0.45;
/** Save and offer resume only after the viewer has watched this many real seconds. */
export const VTURB_RESUME_AFTER_SECONDS = 10;
/** Treat a saved timestamp this close to the end as a finished watch. */
export const VTURB_FINISHED_SLACK_SECONDS = 1.25;

export const VTURB_SEEK_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "j",
  "J",
  "l",
  "L",
]);

export interface VturbProgressRecord {
  seconds: number;
  duration: number;
}

/**
 * VTurb-style fake progress: the bar races ahead early, then eases toward 100%
 * near the real end. At 25% of runtime the bar is already halfway across.
 */
export function vturbFakeProgressPercent(currentTime: number, duration: number): number {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, currentTime / duration));
  return Math.sqrt(ratio) * 100;
}

export function readVturbProgress(storageKey: string): VturbProgressRecord | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "number") {
      return Number.isFinite(parsed) && parsed >= 0 ? { seconds: parsed, duration: 0 } : null;
    }
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Partial<VturbProgressRecord>;
    const seconds = Number(record.seconds);
    const duration = Number(record.duration);
    if (!Number.isFinite(seconds) || seconds < 0) return null;
    return {
      seconds,
      duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
    };
  } catch {
    return null;
  }
}

export function writeVturbProgress(storageKey: string, seconds: number, duration: number): void {
  if (!Number.isFinite(seconds) || seconds < VTURB_RESUME_AFTER_SECONDS) return;
  try {
    const payload: VturbProgressRecord = {
      seconds,
      duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
    };
    localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    /* storage unavailable */
  }
}

export function clearVturbProgress(storageKey: string): void {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    /* storage unavailable */
  }
}

export function shouldOfferVturbResume(
  record: VturbProgressRecord | null,
  resumeAfter = VTURB_RESUME_AFTER_SECONDS,
): boolean {
  if (!record) return false;
  if (record.seconds < resumeAfter) return false;
  if (record.duration > 0 && record.seconds >= record.duration - VTURB_FINISHED_SLACK_SECONDS) {
    return false;
  }
  return true;
}
