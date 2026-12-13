import { useEffect, useRef, useState, type ReactNode } from "react";
import { Lock, Sparkles, UserRound, Volume2, VolumeX, Zap } from "lucide-react";

import { playCashCredit, primeCashAudio, setCashMuted } from "@/lib/cash-sound";
import { readStoredQuery, saveProfile } from "@/lib/funnel-session";
import {
  LOADING_TOASTS,
  PORTALS,
  STARTER_UNLOCKED,
  STEPS,
  TIMING,
  fillName,
  formatMoney,
  preloadOfferPage,
  progressCaption,
  questionProgress,
  type QuizStep,
} from "@/lib/quiz-flow";

function ThriveLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`text-center ${compact ? "" : "mb-2"}`} aria-label="Time to Thrive">
      <div className="text-base leading-none text-[#f5c518]" aria-hidden>
        ♔
      </div>
      <div className="font-serif text-[11px] font-semibold tracking-[0.42em] text-[#f6d978]">
        TIME TO
      </div>
      <div className="font-serif text-[2.15rem] font-bold leading-none tracking-wide">
        <span className="ttt-gold-text">THRIVE</span>
      </div>
      <div className="mx-auto mt-1 h-[2px] w-28 bg-gradient-to-r from-transparent via-[#f5c518] to-transparent shadow-[0_0_12px_#f5c518]" />
    </div>
  );
}

function BankCard({ name, amount, delta }: { name: string; amount: number; delta: number }) {
  const [shown, setShown] = useState(amount);
  const shownRef = useRef(amount);

  useEffect(() => {
    const from = shownRef.current;
    const to = amount;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / TIMING.balanceAnimMs);
      const eased = 1 - (1 - t) ** 3;
      const value = Math.round(from + (to - from) * eased);
      shownRef.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [amount]);

  return (
    <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-2xl shadow-lg">
      <div className="bg-[#0c2348] px-4 py-2 text-white">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] text-[#f5c518]">
          <span aria-hidden>⌂</span> TIME TO THRIVE
        </div>
        <div className="text-sm font-semibold">Welcome, {name}</div>
      </div>
      <div className="bg-white px-4 py-3 text-[#0c2348]">
        <div className="text-[11px] text-neutral-500">Your simulated balance</div>
        <div className="text-[1.65rem] font-bold leading-tight tracking-tight">
          {formatMoney(shown)}
        </div>
        {delta > 0 ? (
          <div className="text-sm font-semibold text-emerald-600">↗ +{formatMoney(delta)}</div>
        ) : null}
      </div>
    </div>
  );
}

function PortalRow({ unlocked }: { unlocked: readonly string[] }) {
  const open = PORTALS.filter((portal) => unlocked.includes(portal.id));
  const remainder = open.length % 5;
  const lockedCount = remainder === 0 ? 0 : 5 - remainder;
  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-1.5 sm:gap-2">
      {open.map((portal) => (
        <div
          key={portal.id}
          className="rounded-xl border border-[#e6c15a] bg-[#141000]/80 p-1 shadow-[0_0_12px_rgba(230,180,40,0.25)]"
        >
          <img
            src={portal.image}
            alt=""
            decoding="async"
            className="aspect-[4/3] w-full rounded-lg object-cover"
          />
          <p className="mt-1 text-center text-[8px] font-semibold leading-tight text-[#f6d978] sm:text-[10px]">
            {portal.label}
          </p>
        </div>
      ))}
      {Array.from({ length: lockedCount }, (_, index) => (
        <div
          key={`locked-${index}`}
          className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0c1018] text-neutral-500"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden />
          <span className="mt-1 text-[9px]">Locked</span>
        </div>
      ))}
    </div>
  );
}

function GoldButton({
  children,
  type = "button",
  disabled = false,
  onClick,
  onPointerDown,
  testId,
}: {
  children: ReactNode;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  onPointerDown?: () => void;
  testId?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerDown={onPointerDown}
      data-testid={testId}
      className="ttt-gold-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base"
    >
      {children}
    </button>
  );
}

function isQuestion(
  step: QuizStep | undefined,
): step is Extract<QuizStep, { kind: "number" | "choice" }> {
  return step?.kind === "number" || step?.kind === "choice";
}

function TransformationLoader({
  name,
  balance,
  muted,
  onToggleMute,
}: {
  name: string;
  balance: number;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [toastIndex, setToastIndex] = useState(0);

  useEffect(() => {
    preloadOfferPage();
    const started = performance.now();
    let frame = 0;
    let last = -1;
    let redirected = false;
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / TIMING.loadingMs);
      const pct = t >= 1 ? 100 : Math.floor(t * 100);
      if (pct !== last) {
        last = pct;
        setProgress(pct);
      }
      if (t < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (redirected) return;
      redirected = true;
      const stored = readStoredQuery();
      const search = window.location.search || (stored ? `?${stored}` : "");
      window.location.assign(`/offer${search}`);
    };
    frame = requestAnimationFrame(tick);
    const toastTimer = window.setInterval(() => {
      setToastIndex((current) => (current + 1) % LOADING_TOASTS.length);
    }, TIMING.loadingToastMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(toastTimer);
    };
  }, []);

  const loadingToast = LOADING_TOASTS[toastIndex] ?? LOADING_TOASTS[0];

  return (
    <main
      data-testid="quiz-loading"
      className="relative min-h-screen bg-cover bg-center px-3 py-8"
      style={{ backgroundImage: "url(/images/manifestation-boost-bg.webp)" }}
    >
      <button
        type="button"
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        onClick={onToggleMute}
        className="fixed right-3 top-3 z-40 grid h-9 w-9 place-items-center rounded-full border border-[#f5c518] bg-black/50 text-[#f5c518]"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
      <div className="pointer-events-none absolute right-4 top-16 z-30 max-w-[260px] rounded-xl border border-[#e6b325] bg-black/80 px-3 py-2 text-xs text-[#f6d978]">
        <div className="text-[10px] font-bold tracking-widest text-[#f5c518]">PROCESSING</div>
        {loadingToast}
      </div>
      <section className="relative mx-auto w-full max-w-[520px] rounded-3xl border-2 border-[#e6b325] bg-[#070b14]/92 px-4 py-7 text-center shadow-[0_0_40px_rgba(230,179,37,0.25)]">
        <span className="absolute left-6 top-8 h-3 w-3 rounded-full bg-[#f5c518] shadow-[0_0_12px_#f5c518]" />
        <span className="absolute right-8 top-16 h-2.5 w-2.5 rounded-full bg-[#f5c518]" />
        <ThriveLogo compact />
        <h2 className="mt-4 font-serif text-2xl font-bold leading-tight text-white sm:text-3xl">
          {name}, your Divine Manifestation Script is being created...
        </h2>
        <div className="mx-auto mt-2 h-[2px] w-24 bg-[#f5c518]" />
        <p className="mt-3 text-sm font-semibold text-[#f5c518]">
          Processing your answers with divine precision
        </p>
        <div className="mt-4">
          <BankCard name={name} amount={balance} delta={0} />
        </div>
        <div className="mt-5">
          <div className="h-2.5 overflow-hidden rounded-full bg-[#1c2433]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#c48a00] to-[#ffe566]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-sm">
            <span className="text-xs italic text-[#f6d978]/80">Starting transformation...</span>
            <span className="text-2xl font-bold text-[#f5c518]">{progress}%</span>
          </div>
        </div>
        <div className="mt-6 flex items-center gap-3 text-[#f5c518]">
          <span className="h-px flex-1 bg-[#e6b325]/50" />
          <span className="text-sm font-semibold">Unlocked Portals</span>
          <span className="h-px flex-1 bg-[#e6b325]/50" />
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {PORTALS.map((portal) => (
            <div
              key={portal.id}
              className="relative rounded-xl border border-[#e6b325] bg-black/40 p-1"
            >
              <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-[#f5c518] text-[10px] font-bold text-black">
                ✓
              </span>
              <img
                src={portal.image}
                alt=""
                decoding="async"
                className="aspect-square w-full rounded-lg object-cover"
              />
              <p className="mt-1 text-[8px] leading-tight text-[#f6d978] sm:text-[10px]">
                {portal.label}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-6 font-serif text-sm italic text-white/80">
          “We&apos;re preparing your Divine Manifestation Script, based on everything you&apos;ve
          told us, {name}...”
        </p>
        <p className="mt-2 text-xs text-neutral-400">You will be redirected automatically</p>
        <div className="mt-3 flex justify-center gap-2">
          <span className="ttt-dot h-2.5 w-2.5 rounded-full bg-[#f5c518]" />
          <span
            className="ttt-dot h-2.5 w-2.5 rounded-full bg-[#f5c518]"
            style={{ animationDelay: "0.2s" }}
          />
          <span
            className="ttt-dot h-2.5 w-2.5 rounded-full bg-[#f5c518]"
            style={{ animationDelay: "0.4s" }}
          />
        </div>
      </section>
    </main>
  );
}

export function QuizExperience() {
  const [index, setIndex] = useState(0);
  const [name, setName] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [balance, setBalance] = useState(0);
  const [lastDelta, setLastDelta] = useState(0);
  const [toast, setToast] = useState<{ amount: number; key: number } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [digits, setDigits] = useState("");
  const [muted, setMuted] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([...STARTER_UNLOCKED]);
  const [busy, setBusy] = useState(false);

  const balanceRef = useRef(0);
  const nameRef = useRef("");
  const unlockedRef = useRef<string[]>([...STARTER_UNLOCKED]);
  const alive = useRef(true);
  const acting = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    setCashMuted(muted);
  }, [muted]);

  const step = STEPS[index];

  useEffect(() => {
    const upcoming = [STEPS[index + 1], STEPS[index + 2]];
    for (const next of upcoming) {
      if (next && "image" in next && typeof next.image === "string") {
        const img = new Image();
        img.decoding = "async";
        img.src = next.image;
      }
    }
  }, [index]);

  function persist(nextName = nameRef.current, nextBalance = balanceRef.current) {
    saveProfile({
      name: nextName || "Friend",
      balance: nextBalance,
      unlocked: unlockedRef.current,
    });
  }

  function addMoney(amount: number) {
    if (amount <= 0) return;
    balanceRef.current += amount;
    setBalance(balanceRef.current);
    setLastDelta(amount);
    setToast({ amount, key: Date.now() });
    persist();
  }

  function unlockPortal(portalId: string) {
    if (unlockedRef.current.includes(portalId)) return;
    unlockedRef.current = [...unlockedRef.current, portalId];
    setUnlocked(unlockedRef.current);
  }

  function goTo(nextIndex: number, skipUnlockCredit = false) {
    const next = STEPS[nextIndex];
    if (!next) return;
    if (next.kind === "unlock") {
      unlockPortal(next.portalId);
      if (next.credit > 0 && !skipUnlockCredit) addMoney(next.credit);
    }
    setIndex(nextIndex);
    setBusy(false);
    setProcessing(false);
  }

  function submitNumber() {
    if (acting.current) return;
    const entered = Number.parseInt(digits, 10);
    if (!Number.isFinite(entered) || entered < 0) return;
    acting.current = true;
    primeCashAudio();
    playCashCredit();
    setBusy(true);
    setProcessing(true);
    addMoney(entered);
    window.setTimeout(() => {
      if (!alive.current) return;
      addMoney(entered * 100);
      goTo(index + 1);
      acting.current = false;
    }, TIMING.answerPauseMs);
  }

  function pressAnswer(credit: number) {
    if (acting.current) return;
    acting.current = true;
    primeCashAudio();
    playCashCredit();
    setBusy(true);
    setProcessing(true);
    if (credit > 0) addMoney(credit);
    const next = STEPS[index + 1];
    const skipUnlockCredit = Boolean(next?.kind === "unlock" && next.credit > 0 && credit <= 0);
    if (skipUnlockCredit && next?.kind === "unlock") addMoney(next.credit);
    window.setTimeout(() => {
      if (!alive.current) return;
      goTo(index + 1, skipUnlockCredit);
      acting.current = false;
    }, TIMING.answerPauseMs);
  }

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), TIMING.toastMs);
    return () => window.clearTimeout(id);
  }, [toast]);

  const toastNode = toast ? (
    <div
      className="fixed left-1/2 top-3 z-[70] w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl bg-white px-3 py-2.5 text-left shadow-2xl"
      role="status"
    >
      <div className="flex items-start gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0c2348] text-xs text-[#f5c518]">
          ⌂
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-[10px] font-bold tracking-wide text-[#0c2348]">
            <span>TIME TO THRIVE</span>
            <span className="font-medium text-neutral-400">now</span>
          </div>
          <div className="text-sm font-semibold text-neutral-800">
            Prosperity visualization updated
          </div>
          <div className="text-sm font-bold text-emerald-600">+{formatMoney(toast.amount)}</div>
          <div className="text-xs text-neutral-500">
            Your simulated balance is growing, {name || "Friend"}
          </div>
        </div>
      </div>
    </div>
  ) : null;

  const muteButton = (
    <button
      type="button"
      aria-label={muted ? "Unmute sound" : "Mute sound"}
      onClick={() => setMuted((value) => !value)}
      className="fixed right-3 top-3 z-40 grid h-9 w-9 place-items-center rounded-full border border-[#f5c518] bg-black/50 text-[#f5c518]"
    >
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </button>
  );

  if (!step) return null;

  if (step.kind === "landing") {
    return (
      <main
        data-testid="quiz-landing"
        className="flex min-h-screen items-center justify-center bg-[#061018] bg-cover bg-center px-4 py-10"
      >
        <style>{`
          [data-testid="quiz-landing"] {
            background-image: url("/images/welcome-hero-mobile.webp");
          }
          @media (min-width: 768px) {
            [data-testid="quiz-landing"] {
              background-image: url("/images/welcome-hero-desktop.webp");
            }
          }
        `}</style>
        <form
          className="w-full max-w-[420px] text-center"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = nameDraft.trim().replace(/\s+/g, " ");
            if (!trimmed) return;
            primeCashAudio();
            nameRef.current = trimmed;
            setName(trimmed);
            persist(trimmed, 0);
            goTo(1);
          }}
        >
          <ThriveLogo />
          <h1 className="mt-5 font-serif text-[1.85rem] font-bold leading-tight text-white">
            God did not bring you here by accident.
          </h1>
          <p className="mt-3 font-serif text-lg font-medium text-[#f5c518]">
            Today, take your first step toward a life of faith and prosperity.
          </p>
          <p className="mx-auto mt-3 max-w-xs text-sm text-white/90">
            Enter your name below and begin your personal journey toward prosperity.
          </p>
          <label className="mt-5 flex items-center justify-center gap-2 text-sm font-semibold text-[#f5c518]">
            <UserRound className="h-4 w-4" aria-hidden /> Enter your name
          </label>
          <input
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            placeholder="Enter your name here"
            aria-label="Enter your name"
            data-testid="name-input"
            className="mt-2 w-full rounded-xl border border-[#f5c518] bg-white px-4 py-3 text-center text-neutral-800 shadow-[0_0_18px_rgba(245,197,24,0.35)] outline-none placeholder:text-neutral-400"
          />
          <div className="mt-3">
            <GoldButton type="submit" testId="start-journey">
              <Zap className="h-4 w-4" aria-hidden /> Start My Journey →
            </GoldButton>
          </div>
        </form>
      </main>
    );
  }

  if (step.kind === "phrase") {
    return (
      <main
        data-testid="quiz-phrase"
        className="flex min-h-screen items-center justify-center bg-cover bg-center px-4 py-10"
        style={{ backgroundImage: "url(/images/celestial-background.webp)" }}
      >
        <div className="w-full max-w-md">
          <ThriveLogo />
          <div className="relative mt-6 rounded-2xl border border-[#e6b325] bg-black/80 p-5 text-center shadow-[0_0_24px_rgba(230,179,37,0.25)]">
            <Sparkles className="absolute right-3 top-3 h-4 w-4 text-[#f5c518]" aria-hidden />
            <h2 className="font-serif text-xl font-semibold text-white">
              {name}, before we continue...
            </h2>
            <div className="mt-4 rounded-xl border border-[#e6b325]/80 bg-[#0c1a33] px-4 py-4">
              <p className="text-sm font-bold text-[#f5c518]">Repeat this phrase out loud:</p>
              <p className="mt-2 font-serif text-lg italic text-white/90">
                “The life of my dreams begins with my choice.”
              </p>
            </div>
            <p className="mt-3 text-xs text-neutral-400">
              Only click continue after repeating it out loud.
            </p>
            <div className="mt-4">
              <GoldButton testId="continue-phrase" onClick={() => goTo(index + 1)}>
                <Sparkles className="h-4 w-4" aria-hidden /> Continue Journey
              </GoldButton>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (step.kind === "loading") {
    return (
      <TransformationLoader
        name={name}
        balance={balance}
        muted={muted}
        onToggleMute={() => setMuted((value) => !value)}
      />
    );
  }

  let backdropIndex = index;
  if (!isQuestion(step)) {
    for (let cursor = index; cursor >= 0; cursor -= 1) {
      if (isQuestion(STEPS[cursor])) {
        backdropIndex = cursor;
        break;
      }
    }
  }
  const backdrop = STEPS[backdropIndex];
  const progress = questionProgress(backdropIndex);
  const modal = step.kind === "unlock" || step.kind === "message" ? step : null;

  return (
    <div
      data-testid="quiz-question"
      data-step={step.kind}
      className="min-h-screen bg-black bg-cover bg-center text-white"
      style={{ backgroundImage: "url(/images/celestial-background.webp)" }}
    >
      {muteButton}
      {toastNode}
      <header className="mx-auto w-full max-w-6xl px-3 pb-4 pt-4 sm:px-6">
        <ThriveLogo compact />
        <p className="mt-2 text-center text-sm font-semibold text-[#f5c518]">
          Hello, {name} Your Journey has begun...
        </p>
        <div className="mt-3">
          <BankCard name={name} amount={balance} delta={lastDelta} />
        </div>
        <div className="mt-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-[#1a2230]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#c48a00] to-[#ffe566]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between gap-3 text-[11px] sm:text-xs">
            <span className="italic text-[#f6d978]/80">{progressCaption(progress)}</span>
            <span className="shrink-0 text-neutral-300">{progress}%</span>
          </div>
        </div>
        <div className="mt-3">
          <PortalRow unlocked={unlocked} />
        </div>
      </header>

      {isQuestion(backdrop) ? (
        <section className="mx-auto w-full max-w-5xl px-3 pb-16 sm:px-6">
          <div
            className={`relative rounded-2xl border border-[#e6b325]/70 bg-black/55 px-3 py-8 shadow-[inset_0_0_80px_rgba(0,0,0,0.45)] sm:px-8 ${
              modal || processing ? "pointer-events-none blur-[1px]" : ""
            }`}
          >
            {processing ? (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-black/55 backdrop-blur-sm">
                <p className="text-sm font-semibold text-white">Processing your answers...</p>
              </div>
            ) : null}
            <div className="text-center">
              <span className="inline-block rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] text-neutral-300">
                {backdrop.pill}
              </span>
              <h2 className="mx-auto mt-4 max-w-3xl text-lg font-bold sm:text-xl">
                {fillName(backdrop.question, name)}
              </h2>
            </div>
            {backdrop.kind === "number" ? (
              <form
                className="mx-auto mt-6 max-w-3xl space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitNumber();
                }}
              >
                <input
                  inputMode="numeric"
                  value={digits}
                  placeholder="Enter numbers only (e.g. 1500)"
                  aria-label="Enter numbers only"
                  data-testid="balance-input"
                  onChange={(event) => setDigits(event.target.value.replace(/[^\d]/g, ""))}
                  className="w-full rounded-lg border border-[#f5c518] bg-white px-4 py-3 text-center text-neutral-800 outline-none"
                />
                <GoldButton
                  type="submit"
                  disabled={busy || digits.length === 0}
                  testId="balance-continue"
                  onPointerDown={() => {
                    if (busy) return;
                    submitNumber();
                  }}
                  onClick={() => submitNumber()}
                >
                  {processing ? "Processing..." : "Continue"}
                </GoldButton>
              </form>
            ) : (
              <div className="mx-auto mt-6 flex max-w-3xl flex-col gap-3">
                {backdrop.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={busy}
                    data-testid="quiz-option"
                    onPointerDown={() => pressAnswer(backdrop.credit)}
                    onClick={() => pressAnswer(backdrop.credit)}
                    className="ttt-answer rounded-lg px-4 py-3 text-left text-sm sm:text-base"
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}

      {modal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4">
          <div
            role="dialog"
            aria-modal="true"
            data-testid="quiz-modal"
            className="w-full max-w-sm rounded-2xl border-[3px] border-[#f5c518] bg-[#07080c] px-5 py-6 text-center shadow-[0_0_36px_rgba(245,197,24,0.55)]"
          >
            {modal.kind === "unlock" ? (
              <>
                <div className="flex items-center justify-center gap-2 text-sm font-bold tracking-wide text-[#f5c518]">
                  <span className="grid h-5 w-5 place-items-center rounded-full border border-[#f5c518] text-xs">
                    ✓
                  </span>
                  UNLOCKED!
                  <Sparkles className="h-4 w-4" aria-hidden />
                </div>
                <img
                  src={modal.image}
                  alt=""
                  className="mx-auto mt-4 h-[85px] w-[85px] rounded-xl border-2 border-[#f5c518] object-cover"
                />
                <h3 className="mt-3 font-serif text-xl font-bold text-[#f5c518]">{modal.title}</h3>
                <p className="mt-2 text-sm text-white/90">{fillName(modal.body, name)}</p>
                {modal.showNewBalance ? (
                  <div className="mt-4 rounded-lg bg-[#0c2348] px-3 py-2 text-sm font-bold text-white">
                    New Balance: {formatMoney(balance)}
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <img
                  src={modal.image}
                  alt=""
                  className="mx-auto h-[85px] w-[85px] rounded-xl border-2 border-[#f5c518] object-cover"
                />
                <h3 className="mt-3 font-serif text-xl font-bold text-[#f5c518]">{name}</h3>
                <p className="mt-2 text-sm text-white/90">{modal.body}</p>
              </>
            )}
            <div className="mt-5">
              <GoldButton testId="modal-continue" onClick={() => goTo(index + 1)}>
                <Zap className="h-4 w-4" aria-hidden /> {modal.button}
              </GoldButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
