/**
 * Cash-register cue via the Web Audio API, matching the competitor:
 * fetch the mp3, decode it to an AudioBuffer, unlock the context on the first
 * gesture with a 1-sample buffer, then start() the decoded buffer.
 * Playback is synchronous once the buffer is ready, so it lines up with pointerdown.
 */
let ctx: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let loading: Promise<void> | null = null;
let unlocked = false;
let muted = false;
let lastStart = -1;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  return ctx;
}

function loadBuffer(audio: AudioContext): Promise<void> {
  if (buffer) return Promise.resolve();
  loading ??= fetch("/sounds/cash-register.mp3")
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .then((data) => {
      if (!data) throw new Error("missing cash-register audio");
      return audio.decodeAudioData(data.slice(0));
    })
    .then((decoded) => {
      buffer = decoded;
    })
    .catch(() => {
      loading = null;
    });
  return loading;
}

if (typeof window !== "undefined") {
  const audio = audioContext();
  if (audio) void loadBuffer(audio);
}

/** Call inside the first user gesture so later start() is not blocked. */
export function primeCashAudio(): void {
  try {
    const audio = audioContext();
    if (!audio) return;
    if (audio.state === "suspended") void audio.resume();
    if (!unlocked) {
      const silent = audio.createBuffer(1, 1, 22050);
      const src = audio.createBufferSource();
      src.buffer = silent;
      src.connect(audio.destination);
      try {
        src.start(0);
      } catch {
        // A suspended context rejects start(); resume() above unlocks the next tap.
      }
      unlocked = true;
    }
    void loadBuffer(audio);
  } catch {
    // Sound must never block the button that unlocked it.
  }
}

export function setCashMuted(value: boolean): void {
  muted = value;
}

/** Play at the current audio clock. Ignores a second start within 300ms, same as the competitor. */
export function playCashCredit(): void {
  try {
    const audio = audioContext();
    if (!audio || muted) return;
    if (audio.state === "suspended") void audio.resume();
    if (!buffer) {
      void loadBuffer(audio);
      return;
    }
    const now = audio.currentTime;
    if (lastStart >= 0 && now - lastStart < 0.3) return;
    lastStart = now;
    const gain = audio.createGain();
    gain.gain.value = 0.7;
    const src = audio.createBufferSource();
    src.buffer = buffer;
    src.connect(gain);
    gain.connect(audio.destination);
    src.start(0);
  } catch {
    // Ignore autoplay rejection; the tap itself still advances the quiz.
  }
}
