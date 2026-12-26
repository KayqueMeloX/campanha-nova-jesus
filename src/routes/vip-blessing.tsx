import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { UPSELL_VALUES } from "@/lib/checkout-links";
import { sendMetaEventBeacon } from "@/lib/meta-browser-signals";
import {
  VIP_REVEAL_SECONDS,
  VIP_TIER_LIST,
  VIP_UNLOCK_KEY,
  VIP_VIDEO_POSTER,
  VIP_VIDEO_SRC,
  vipCheckoutHref,
  vipUnlockedFromSearch,
  type VipKey,
  type VipTier,
} from "@/lib/vip-blessing";

export const Route = createFileRoute("/vip-blessing")({
  component: VipBlessingPage,
  head: () => ({
    meta: [
      { title: "VIP Blessing Sanctuary — My Faith Sanctuary" },
      { name: "description", content: "Watch your private VIP Blessing message, then choose the 40-Day Breakthrough Sanctuary, the 365-Day Royal Covenant Vault, or the Inner Circle collection." },
      { property: "og:title", content: "VIP Blessing Sanctuary — Private Invitation" },
      { property: "og:description", content: "A private member invitation to the VIP Blessing Sanctuary collections, delivered by email after checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap" },
    ],
  }),
});

function persistUnlock(): void {
  try { localStorage.setItem(VIP_UNLOCK_KEY, "1"); } catch { /* storage unavailable */ }
}

function alreadyUnlocked(): boolean {
  try { return localStorage.getItem(VIP_UNLOCK_KEY) === "1"; } catch { return false; }
}

function currentSearch(): string {
  if (typeof window === "undefined") return "";
  let search = window.location.search || "";
  try {
    if (window.top && window.top !== window && window.top.location.search) search = window.top.location.search;
  } catch { /* cross-origin parent */ }
  return search;
}

const VIP_SEEK_TOLERANCE_SECONDS = 0.45;
const VIP_SEEK_KEYS = new Set([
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

export function VipBlessingPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const watchedTime = useRef(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const nextSearch = currentSearch();
    setSearch(nextSearch);
    if (vipUnlockedFromSearch(nextSearch) || alreadyUnlocked()) {
      persistUnlock();
      setRevealed(true);
    }
  }, []);

  const unlock = () => {
    persistUnlock();
    setRevealed(true);
  };

  const playMessage = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    const play = video.play();
    if (play && play.catch) play.catch(() => {});
    setStarted(true);
    setPaused(false);
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || !started) return;
    if (video.paused) {
      const play = video.play();
      if (play && play.catch) play.catch(() => {});
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  };

  const rememberWatched = (video: HTMLVideoElement) => {
    if (video.seeking) return;
    if (video.currentTime + VIP_SEEK_TOLERANCE_SECONDS >= watchedTime.current) {
      watchedTime.current = Math.max(watchedTime.current, video.currentTime);
    }
  };

  const lockSeek = (video: HTMLVideoElement) => {
    const allowed = watchedTime.current;
    if (
      video.currentTime > allowed + VIP_SEEK_TOLERANCE_SECONDS ||
      video.currentTime + VIP_SEEK_TOLERANCE_SECONDS < allowed
    ) {
      video.currentTime = allowed;
    }
  };

  const onTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    rememberWatched(video);
    if (!revealed && video.currentTime >= VIP_REVEAL_SECONDS) unlock();
  };

  const blockSeekKeys = (event: KeyboardEvent<HTMLVideoElement>) => {
    if (VIP_SEEK_KEYS.has(event.key)) event.preventDefault();
  };

  const checkoutHref = (key: VipKey) => vipCheckoutHref(key, search);

  const onCheckout = (tier: VipTier, event: MouseEvent<HTMLAnchorElement>) => {
    try {
      const w = window as Window & { fbq?: (...args: unknown[]) => void; __icEventId?: string; __icFired?: boolean; __icBeaconSent?: boolean };
      const value = UPSELL_VALUES[tier.key] ?? tier.usd;
      const eventId = w.__icEventId || (w.__icEventId = `ic_${tier.key}_${Date.now()}`);
      if (typeof w.fbq === "function" && !w.__icFired) {
        w.__icFired = true;
        w.fbq("track", "InitiateCheckout", { value, currency: "USD" }, { eventID: eventId });
      }
      if (!w.__icBeaconSent) {
        w.__icBeaconSent = true;
        sendMetaEventBeacon({ eventName: "InitiateCheckout", eventId, value, currency: "USD" });
      }
    } catch { /* tracking must never block checkout */ }
    try {
      if (window.top && window.top !== window) {
        event.preventDefault();
        window.top.location.href = checkoutHref(tier.key);
      }
    } catch { /* stay on the in-page link */ }
  };

  return (
    <div className="relative isolate min-h-screen w-full bg-[#fffaf0] text-[#0d1730]" style={{ fontFamily: "Manrope, sans-serif" }}>
      <style>{`@keyframes vipReveal { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }`}</style>
      <header className="mx-auto max-w-5xl px-4 pt-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#b88812]">My Faith Sanctuary · Private VIP Invitation</p>
        <h1 className="mt-3 text-4xl font-bold leading-tight text-[#0d1730] md:text-5xl" style={{ fontFamily: '"Cormorant Garamond", serif' }}>
          Your Private VIP Blessing Sanctuary
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-[#3b4a68]">
          Watch this short message first. Then choose the sacred print-ready collection prepared for you and your household.
        </p>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="relative mx-auto aspect-video w-full max-w-3xl overflow-hidden rounded-2xl border-[3px] border-[#b88812] bg-[#0d1730] shadow-[0_18px_50px_rgba(13,23,48,0.18)]">
          <video
            ref={videoRef}
            src={VIP_VIDEO_SRC}
            poster={VIP_VIDEO_POSTER}
            playsInline
            preload="metadata"
            controls={false}
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(event) => event.preventDefault()}
            onClick={started ? togglePlayback : undefined}
            onKeyDown={blockSeekKeys}
            onSeeking={(event) => lockSeek(event.currentTarget)}
            onSeeked={(event) => lockSeek(event.currentTarget)}
            onTimeUpdate={onTimeUpdate}
            onPlay={() => setPaused(false)}
            onPause={() => {
              if (started) setPaused(true);
            }}
            onError={unlock}
            onEnded={unlock}
            className="h-full w-full cursor-pointer object-cover"
          />
          {!started && (
            <button
              type="button"
              onClick={playMessage}
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0d1730]/45 p-6 text-center"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#b88812] text-4xl text-[#fffaf0] shadow-[0_0_30px_rgba(184,136,18,0.55)]">▶</span>
              <span className="max-w-sm rounded-xl bg-[#b88812] px-5 py-3 text-base font-bold text-[#fffaf0] shadow-lg">
                Tap to Watch Your Private Blessing Message
              </span>
            </button>
          )}
          {started && paused && (
            <button
              type="button"
              onClick={togglePlayback}
              aria-label="Resume video"
              className="absolute inset-0 flex items-center justify-center bg-[#0d1730]/40"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#b88812] text-4xl text-[#fffaf0] shadow-[0_0_30px_rgba(184,136,18,0.55)]">▶</span>
            </button>
          )}
        </div>

        {!revealed && (
          <p className="mt-6 text-center text-sm font-semibold text-[#3b4a68]">
            Keep watching — your 3 private paths will appear below in a moment.
          </p>
        )}

        {revealed && (
          <section id="vip-plans" className="mt-10" style={{ animation: "vipReveal 0.6s ease-out" }}>
            <h2 className="text-center text-3xl font-bold text-[#0d1730]" style={{ fontFamily: '"Cormorant Garamond", serif' }}>
              Make Your Choice Now
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
              {VIP_TIER_LIST.map((tier) => (
                <VipPlanCard key={tier.key} tier={tier} href={checkoutHref(tier.key)} onCheckout={onCheckout} />
              ))}
            </div>
          </section>
        )}

        <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-[#b88812]/40 bg-white p-6 text-center shadow-[0_10px_30px_rgba(13,23,48,0.08)]">
          <h2 className="text-2xl font-bold text-[#0d1730]" style={{ fontFamily: '"Cormorant Garamond", serif' }}>30-Day Peace-of-Mind Guarantee</h2>
          <p className="mt-3 text-[#3b4a68]">
            If a collection is not right for you, write to support within 30 days and we will refund your payment. Every PDF is delivered by email after VendePay confirms the order.
          </p>
          <p className="mt-4 text-sm font-semibold text-[#b88812]">🔒 Secure checkout · One-time payment · Instant digital delivery</p>
        </section>

        <p className="mt-8 text-center">
          <a href="/app" className="text-sm font-semibold text-[#0d1730] underline underline-offset-4 hover:text-[#b88812]">
            Back to My Faith Sanctuary
          </a>
        </p>
      </main>
    </div>
  );
}

function VipPlanCard({
  tier,
  href,
  onCheckout,
}: {
  tier: VipTier;
  href: string;
  onCheckout: (tier: VipTier, event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const headingId = `vip-${tier.key}`;
  const price = <span translate="no" className="notranslate">${tier.usd}</span>;
  return (
    <article aria-labelledby={headingId} className={`relative flex flex-col gap-3 rounded-2xl border-[3px] bg-white p-4 shadow-[0_12px_32px_rgba(13,23,48,0.1)] ${tier.featured ? "border-[#b88812]" : "border-[#b88812]/70"}`}>
      {tier.badge ? (
        <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#b88812] bg-[#fffaf0] px-4 py-1 text-sm font-bold text-[#b88812] shadow-lg">
          {tier.badge}
        </span>
      ) : null}
      <a href={href} onClick={(e) => onCheckout(tier, e)} data-checkout-url={href} className="checkout-btn go-to-checkout block w-full cursor-pointer">
        <img
          src={tier.img}
          alt={`${tier.name} $${tier.usd}`}
          width={420}
          height={420}
          className="aspect-square w-full rounded-2xl border-[3px] border-[#b88812] object-cover"
        />
      </a>
      <h3 id={headingId} className="text-2xl font-bold text-[#0d1730]" style={{ fontFamily: '"Cormorant Garamond", serif' }}>
        {tier.name} — {price}
      </h3>
      <ul className="flex flex-1 flex-col gap-1.5 rounded-xl border border-[#b88812]/40 bg-[#fffaf0] p-4 text-left text-sm">
        {tier.deliverables.map((line) => (
          <li key={line} className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-0.5 shrink-0 text-[#b88812]">✓</span>
            <span className="min-w-0">{line}</span>
          </li>
        ))}
      </ul>
      <a
        href={href}
        onClick={(e) => onCheckout(tier, e)}
        data-checkout-url={href}
        className={`checkout-btn go-to-checkout block w-full cursor-pointer rounded-xl px-4 py-4 text-center text-lg font-bold no-underline shadow-lg ${tier.featured ? "bg-[#1f7a3a] text-white" : "bg-[#b88812] text-[#fffaf0]"}`}
      >
        This is the path I choose — {price}
      </a>
      <p className="text-center text-xs text-[#3b4a68]">One-time charge of {price}. No subscription · 30-day money-back guarantee.</p>
    </article>
  );
}
