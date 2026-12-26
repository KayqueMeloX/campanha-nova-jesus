import { rememberCheckoutOrigin } from "@/lib/checkout-back";
import { MUNDPAY_LINKS } from "@/lib/checkout-links";
import { VENDEPAY_PAYMENTS_COPY, offerCheckoutPath, vendepayCheckoutUrl } from "@/lib/vendepay-links";
import { rememberVendePayPending, rememberVendePayVisit } from "@/lib/vendepay-session";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { KitCard } from "@/components/offer/KitCard";
import { OfferInfo } from "@/components/offer/OfferInfo";
import { ReflectionThemes } from "@/components/offer/ReflectionThemes";
import { OFFER_KITS } from "@/lib/offer-kits";

const VSL_VIDEO_SRC = "/media/friend-offer-vsl.mp4";
const VSL_POSTER_SRC = "/media/friend-offer-vsl-cover.jpg";
/** Pitch moment: "Click, choose your seed" with the red down arrow. */
const OFFER_PITCH_REVEAL_SECONDS = 90;
/** Gentle downward nudge so the visitor notices the newly opened offer. */
const OFFER_PITCH_SCROLL_NUDGE_PX = 280;
/** Skip the nudge when the pitch top already sits this far into the viewport. */
const OFFER_PITCH_CLEARLY_VISIBLE_RATIO = 0.55;
/** When the pitch is below the fold, land its top around this viewport ratio. */
const OFFER_PITCH_LANDING_RATIO = 0.6;
/** Keep this much of the VSL on screen after the nudge. */
const OFFER_VIDEO_KEEP_VISIBLE_PX = 120;

function readViewportHeight(): number {
  if (typeof window === "undefined") return 0;
  return window.innerHeight || document.documentElement.clientHeight || 0;
}

function pitchAlreadyClearlyVisible(pitchTop: number, viewportHeight: number): boolean {
  return pitchTop < viewportHeight * OFFER_PITCH_CLEARLY_VISIBLE_RATIO;
}

function offerPitchScrollAmount(
  pitchTop: number,
  viewportHeight: number,
  videoBottom: number | null,
): number {
  if (viewportHeight <= 0 || pitchAlreadyClearlyVisible(pitchTop, viewportHeight)) {
    return 0;
  }

  let amount = OFFER_PITCH_SCROLL_NUDGE_PX;
  if (pitchTop >= viewportHeight) {
    const landingTop = Math.round(viewportHeight * OFFER_PITCH_LANDING_RATIO);
    amount = Math.max(OFFER_PITCH_SCROLL_NUDGE_PX, Math.round(pitchTop - landingTop));
  }

  if (videoBottom != null && videoBottom > 0) {
    const maxKeepVideo = Math.max(0, videoBottom - OFFER_VIDEO_KEEP_VISIBLE_PX);
    amount = Math.min(amount, maxKeepVideo);
  }

  return amount > 0 ? amount : 0;
}

function smoothScrollWindowBy(top: number): void {
  if (typeof window === "undefined" || top <= 0) return;
  try {
    if (typeof window.scrollBy === "function") {
      window.scrollBy({ top, left: 0, behavior: "smooth" });
      return;
    }
  } catch {
    // Older browsers and some test environments reject ScrollToOptions.
  }
  try {
    const currentY = window.pageYOffset || document.documentElement.scrollTop || 0;
    window.scrollTo(0, currentY + top);
  } catch {
    // Scrolling is a hint only; never block the offer reveal.
  }
}

export const Route = createFileRoute("/offer")({
  component: OfferPage,
  head: () => ({
    meta: [
      { title: "Your Divine Manifestation Script — My Faith Sanctuary" },
      { name: "description", content: "Choose your Seed of Faith prayer kit: Sacred Prayers guide, 3 free bonus guides and the members app, with a 30-day guarantee." },
      { property: "og:title", content: "Seed of Faith — Choose Your Prayer Kit" },
      { property: "og:description", content: "Sacred Prayers guide, 3 free bonus guides and the members app, delivered after payment approval." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap" },
    ],
  }),
});

const STRIPE_LINKS: Record<string, string> = MUNDPAY_LINKS;

export function OfferPage() {
  const [userName, setUserName] = useState("");
  const [todayDate, setTodayDate] = useState("");
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [pitchRevealed, setPitchRevealed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pitchScrollDoneRef = useRef(false);

  const revealPitchFromVideo = (video: HTMLVideoElement | null) => {
    if (video && video.currentTime >= OFFER_PITCH_REVEAL_SECONDS) {
      setPitchRevealed(true);
    }
  };

  useEffect(() => {
    // 1. Get user name from sessionStorage
    try {
      const state = JSON.parse(sessionStorage.getItem("planfaith_offer") || "null");
      if (state && state.name) {
        setUserName(String(state.name).trim().toUpperCase());
      }
    } catch (e) {}

    // 2. Format today date
    try {
      setTodayDate(
        new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      );
    } catch (e) {}

    // 3. Load support widget if not present
    try {
      if (typeof document !== "undefined" && !document.getElementById("faith-support-root")) {
        const s = document.createElement("script");
        s.src = "/media/support-widget.js";
        s.defer = true;
        document.body.appendChild(s);
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!pitchRevealed || pitchScrollDoneRef.current) return;

    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      if (cancelled || pitchScrollDoneRef.current) return;
      pitchScrollDoneRef.current = true;

      const pitch = document.getElementById("offerPitch");
      if (!pitch) return;

      const viewportHeight = readViewportHeight();
      const pitchTop = pitch.getBoundingClientRect().top;
      const video = videoRef.current;
      const videoRect = video?.getBoundingClientRect();
      const videoBottom = videoRect && videoRect.height > 0 ? videoRect.bottom : null;
      const amount = offerPitchScrollAmount(pitchTop, viewportHeight, videoBottom);
      if (amount > 0) smoothScrollWindowBy(amount);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [pitchRevealed]);

  const handleUnmute = () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      v.muted = false;
      v.loop = false;
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
    setIsMuted(false);
  };

  const handleVideoClick = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isMuted) {
      handleUnmute();
    } else {
      if (v.paused) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    }
  };

  const getCheckoutUrl = (amt: string) => {
    if (typeof window === "undefined") return offerCheckoutPath(amt);
    let search = window.location.search || "";
    try {
      if (window.top && window.top !== window && window.top.location.search) {
        search = window.top.location.search;
      }
    } catch (e) {}
    return offerCheckoutPath(amt, search);
  };

  const handleCheckoutClick = (amt: string, e: React.MouseEvent<HTMLAnchorElement>) => {
    // 1. Salvar no localStorage
    try {
      localStorage.setItem("faith_selected_seed", amt);
    } catch (err) {}
    rememberCheckoutOrigin(window.location.href);
    rememberVendePayVisit(window.location.search);
    rememberVendePayPending("front");

    // InitiateCheckout (Pixel + UTMify) fires once, on /checkout, to avoid double counting.

    // 4. Se estiver dentro de iframe, forçar navegação no frame pai
    try {
      if (typeof window !== "undefined" && window.top && window.top !== window) {
        e.preventDefault();
        window.top.location.href = getCheckoutUrl(amt);
      }
    } catch (err) {}
  };

  return (
    <div className="theme-faith font-display relative isolate min-h-screen w-full">
      {/* Fixed background image + dark overlay (same structure as reference page) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/background.jpg')", backgroundColor: "#050403" }}
      >
        <div className="absolute inset-0 bg-background/80" />
      </div>

      <header className="mx-auto max-w-3xl px-4 pt-4 font-sans text-sm">
        <nav aria-label="Legal" className="flex flex-wrap justify-center gap-4 font-semibold text-muted-foreground">
          <a href="/support" className="underline underline-offset-4 hover:text-foreground">Support</a>
          <a href="/refund" className="underline underline-offset-4 hover:text-foreground">Refund Policy</a>
          <a href="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</a>
          <a href="/terms" className="underline underline-offset-4 hover:text-foreground">Terms of Use</a>
        </nav>
      </header>

      <div className="mx-auto w-full max-w-3xl px-4 py-8 text-center sm:px-6">
        <h1 className="text-3xl font-bold leading-tight text-primary md:text-5xl">
          {userName
            ? `${userName}, you've made it this far… and that's no accident.`
            : "You've made it this far… and that's no accident."}
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-xl">
          Today is <b>{todayDate || "today"}</b> – the first day of your new reality.
        </p>

        {/* Video Box */}
        <div className="relative mx-auto my-6 max-w-[400px] overflow-hidden rounded-[18px] bg-black shadow-[0_0_35px_rgba(243,195,78,0.25)]">
          <div className="relative w-full pt-[178.22%]">
            <video
              ref={videoRef}
              playsInline
              webkit-playsinline="true"
              disablePictureInPicture
              autoPlay
              muted
              loop
              preload="auto"
              poster={VSL_POSTER_SRC}
              onClick={handleVideoClick}
              onTimeUpdate={() => {
                const v = videoRef.current;
                if (v && v.duration) {
                  setProgress((v.currentTime / v.duration) * 100);
                }
                revealPitchFromVideo(v);
              }}
              onSeeked={() => {
                revealPitchFromVideo(videoRef.current);
              }}
              onError={() => {
                setPitchRevealed(true);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer object-cover"
            >
              <source
                src={VSL_VIDEO_SRC}
                type="video/mp4"
                onError={() => {
                  setPitchRevealed(true);
                }}
              />
            </video>

            {/* Red "Click to Listen" Overlay */}
            {isMuted && (
              <div
                onClick={handleUnmute}
                className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center bg-black/30 transition-opacity duration-300"
              >
                <div className="flex w-[180px] max-w-[85%] animate-pulse flex-col items-center rounded-[10px] bg-[#b31414] px-5 py-4 text-center shadow-[0_0_30px_rgba(179,20,20,0.8)]">
                  <div className="font-sans text-[18px] font-bold leading-tight text-white">
                    Click to
                    <br />
                    <span className="text-[26px] font-extrabold tracking-wide">Listen</span>
                  </div>
                  <div className="my-2">
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="#ffffff">
                      <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                    </svg>
                  </div>
                  <div className="font-sans text-[11px] leading-tight text-white/95">
                    and be first to hear his incredible message
                  </div>
                </div>
              </div>
            )}

            {/* Custom Progress Bar */}
            <div className="absolute bottom-0 left-0 z-10 h-1.5 w-full bg-white/20">
              <div
                className="h-full bg-gradient-to-r from-[#c9a84c] to-[#f3c34e] transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Offer content stays hidden until the VSL pitch at 90s (1:30). */}
        <div
          id="offerPitch"
          className={pitchRevealed ? "block w-full" : "hidden w-full"}
          hidden={!pitchRevealed}
        >
          <ReflectionThemes />
          <OfferInfo />

          <h2 id="chooseHead" className="mt-10 text-3xl font-bold text-primary">
            {userName ? `${userName}, make your choice now` : "Make your choice now"}
          </h2>

          <div id="seeds" className="mx-auto mt-6 flex max-w-md flex-col gap-8">
            {OFFER_KITS.map((kit) => (
              <KitCard
                key={kit.amt}
                kit={kit}
                href={getCheckoutUrl(kit.amt)}
                checkoutUrl={vendepayCheckoutUrl(kit.amt) ?? offerCheckoutPath(kit.amt)}
                onCheckout={handleCheckoutClick}
              />
            ))}
          </div>

          <p className="mt-6 font-sans text-sm italic text-muted-foreground">
            30-day refund guarantee · Immediate digital access · 100% digital, nothing is shipped.
          </p>

          <footer className="mx-auto mt-12 max-w-3xl border-t border-border px-4 py-8 text-center font-sans text-sm text-muted-foreground">
            <nav aria-label="Legal" className="mb-4 flex flex-wrap justify-center gap-4 font-semibold">
              <a href="/support" className="underline underline-offset-4 hover:text-foreground">Support</a>
              <a href="/refund" className="underline underline-offset-4 hover:text-foreground">Refund Policy</a>
              <a href="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</a>
              <a href="/terms" className="underline underline-offset-4 hover:text-foreground">Terms of Use</a>
            </nav>
            <p>Digital product: immediate access to the members area and by email after payment. {VENDEPAY_PAYMENTS_COPY}</p>
            <p className="mx-auto mt-3 max-w-xl italic">
              Inspirational and spiritual content for personal reflection. Results vary from person to person. This is not
              financial, medical, legal or professional advice, and no specific outcome is promised.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
