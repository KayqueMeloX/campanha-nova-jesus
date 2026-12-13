/**
 * One cash-register element for the whole quiz.
 * It lives outside React so a step change cannot remount it and restart or cut the sound.
 */
let cash: HTMLAudioElement | null = null;

function element(): HTMLAudioElement {
  if (!cash) {
    cash = new Audio("/sounds/cash-register.mp3");
    cash.preload = "auto";
  }
  return cash;
}

/** Decode the file during the first click so the later credit sound starts with the balance. */
export function primeCashAudio(): void {
  const audio = element();
  if (audio.dataset["primed"] === "1") return;
  audio.dataset["primed"] = "1";
  const wasMuted = audio.muted;
  audio.muted = true;
  void audio
    .play()
    .then(() => {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = wasMuted;
    })
    .catch(() => {
      audio.muted = wasMuted;
    });
}

export function setCashMuted(muted: boolean): void {
  const audio = element();
  audio.muted = muted;
  if (muted) audio.pause();
}

/** Start the register at the moment a new simulated credit appears. Does not run from render. */
export function playCashCredit(): void {
  const audio = element();
  if (audio.muted) return;
  audio.pause();
  try {
    audio.currentTime = 0;
  } catch {
    // The file may not be seekable on the first tick; play() still starts at the beginning.
  }
  void audio.play().catch(() => undefined);
}
