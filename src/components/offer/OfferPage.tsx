import { useEffect, useRef, useState, type ReactNode } from "react";

import { DsQuietFooter } from "@/components/ds/DsQuietFooter";
import { OfferVslPlayer } from "@/components/offer/OfferVslPlayer";
import { KIT_OFFERS, type KitOffer } from "@/config/checkouts";
import {
  OFFER_PITCH_KEY,
  OFFER_PITCH_SECONDS,
  OFFER_VSL_POSTER,
  OFFER_VSL_SRC,
} from "@/config/offer-vsl";
import { useTrackedHref } from "@/hooks/use-tracked-href";
import { captureIncomingQuery, readProfile, type FunnelProfile } from "@/lib/funnel-session";
import { PORTALS, formatMoney } from "@/lib/quiz-flow";

const FALLBACK: FunnelProfile = {
  name: "Friend",
  balance: 0,
  unlocked: PORTALS.map((portal) => portal.id),
};

function KitCard({ kit }: { kit: KitOffer }) {
  const href = useTrackedHref(kit.checkoutUrl);
  return (
    <article className="flex flex-col items-center text-center" data-testid={`kit-${kit.price}`}>
      <img
        src={kit.image}
        alt={kit.imageAlt}
        width={440}
        height={440}
        loading="lazy"
        decoding="async"
        className="aspect-square w-full max-w-[220px] rounded-xl border-2 border-[#e6b325] object-cover"
      />
      <h3 className="mt-3 font-serif text-lg font-semibold text-[#f6d978]">{kit.name}</h3>
      <p className="mt-1 text-sm font-semibold text-white">{kit.prayers} sacred prayers</p>
      <ul className="mt-2 space-y-1 text-left text-xs text-neutral-300">
        {kit.includes.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
      <a
        href={href}
        data-testid={`buy-${kit.price}`}
        className="ttt-gold-btn mt-3 inline-flex w-full items-center justify-center rounded-xl px-3 py-3 text-center text-sm"
      >
        {kit.button}
      </a>
      <p className="mt-2 text-[11px] text-neutral-400">60-day money-back guarantee</p>
    </article>
  );
}

function StoryCard({ children, tone = "navy" }: { children: ReactNode; tone?: "navy" | "gold" }) {
  const toneClass =
    tone === "gold" ? "border-[#c4a15a] bg-[#2a2112]/80" : "border-[#e6b325]/70 bg-[#070b14]/80";
  return (
    <section
      className={`rounded-2xl border px-4 py-5 text-left text-sm leading-relaxed sm:px-6 ${toneClass}`}
    >
      {children}
    </section>
  );
}

function pitchAlreadySeen(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(OFFER_PITCH_KEY) === "1";
  } catch {
    return false;
  }
}

export function OfferPage() {
  const [profile, setProfile] = useState<FunnelProfile>(FALLBACK);
  const [dateLabel, setDateLabel] = useState("");
  const [seedsReady, setSeedsReady] = useState(false);
  const pitchMarked = useRef(false);

  useEffect(() => {
    captureIncomingQuery();
    const stored = readProfile();
    if (stored) {
      setProfile({
        ...stored,
        unlocked: stored.unlocked.length > 0 ? stored.unlocked : FALLBACK.unlocked,
      });
    }
    setDateLabel(
      new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    );
    if (pitchAlreadySeen()) {
      pitchMarked.current = true;
      setSeedsReady(true);
    }
  }, []);

  const onVslProgress = (seconds: number) => {
    if (pitchMarked.current || seconds < OFFER_PITCH_SECONDS) return;
    pitchMarked.current = true;
    setSeedsReady(true);
    try {
      localStorage.setItem(OFFER_PITCH_KEY, "1");
    } catch {
      /* The buttons still show for this visit. */
    }
  };

  const portals = PORTALS.filter((portal) => profile.unlocked.includes(portal.id));

  return (
    <div className="min-h-screen bg-[#05060c] text-white" data-testid="offer-page">
      <div className="bg-[radial-gradient(ellipse_at_top,#1a2238_0%,#05060c_55%)]">
        <header className="mx-auto max-w-3xl px-4 pb-6 pt-8 text-center">
          <div aria-label="Time to Thrive">
            <div className="text-base text-[#f5c518]">♔</div>
            <div className="font-serif text-[11px] tracking-[0.4em] text-[#f6d978]">TIME TO</div>
            <div className="font-serif text-4xl font-bold">
              <span className="ttt-gold-text">THRIVE</span>
            </div>
          </div>
          <h1 className="mt-6 font-serif text-3xl font-bold leading-tight sm:text-5xl">
            {profile.name}, you&apos;ve made it this far… and that&apos;s no accident.
          </h1>
          <p className="mt-4 text-lg font-semibold text-[#f5c518]">
            {dateLabel
              ? `Today is ${dateLabel} – the first day of your new reality.`
              : "Today is the first day of your new reality."}
          </p>
          <div className="mx-auto mt-2 h-[2px] w-16 bg-[#f5c518]" />
          <div className="mx-auto mt-5 w-full max-w-[280px] overflow-hidden rounded-2xl text-left shadow-lg">
            <div className="bg-[#0c2348] px-4 py-2">
              <div className="text-[10px] font-bold tracking-[0.16em] text-[#f5c518]">
                TIME TO THRIVE
              </div>
              <div className="text-sm font-semibold">Welcome, {profile.name}</div>
            </div>
            <div className="bg-white px-4 py-3 text-[#0c2348]">
              <div className="text-[11px] text-neutral-500">Your simulated balance</div>
              <div className="text-2xl font-bold">{formatMoney(profile.balance)}</div>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-16">
          <section className="text-center">
            <h2 className="font-serif text-xl font-bold text-[#f5c518] sm:text-2xl">
              A Special Message Has Been Prepared Just for You...
            </h2>
            <p className="mt-2 text-sm text-neutral-300">
              Watch the video below to discover what comes next in your journey.
            </p>
            <div className="mt-4">
              <OfferVslPlayer
                src={OFFER_VSL_SRC}
                poster={OFFER_VSL_POSTER}
                onProgress={onVslProgress}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-[#e6b325]/70 bg-[#070b14]/80 px-4 py-5">
            <h2 className="text-center font-semibold text-[#f6d978]">
              🏆 Your Unlocked Prosperity Portals:
            </h2>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {portals.map((portal) => (
                <div key={portal.id} className="text-center">
                  <img
                    src={portal.image}
                    alt=""
                    width={160}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="aspect-square w-full rounded-lg border border-[#e6b325] object-cover"
                  />
                  <p className="mt-1 text-[9px] leading-tight text-[#f6d978] sm:text-xs">
                    {portal.label}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <StoryCard>
            <p>You went through every step…</p>
            <p>👉 Reflected on your life…</p>
            <p>👉 Faced your inner blocks…</p>
            <p>👉 And unlocked breakthroughs that showed… a new life is possible.</p>
            <p className="mt-3">Now… you&apos;re standing before a decision.</p>
            <p>And just like Joseph, Abraham, and Job…</p>
            <p className="mt-2 font-semibold text-[#f5c518]">
              Maybe this... Is your moment of being tested.
            </p>
          </StoryCard>

          <StoryCard tone="gold">
            <p className="font-semibold">📖 Remember…</p>
            <p>👉 Joseph went through prison… before reaching the palace.</p>
            <p>👉 Abraham had to trust… even without understanding.</p>
            <p>👉 Job lost everything… before receiving double.</p>
            <p className="mt-3">And now… you&apos;re also being called… to choose.</p>
          </StoryCard>

          <StoryCard>
            <h2 className="text-center font-serif text-lg font-semibold text-white">
              What Has Been Prepared For You…
            </h2>
            <p className="mt-3">Something special was prepared for you.</p>
            <p>Not just a prayer…</p>
            <p>Not just a beautiful motivational text…</p>
            <p className="mt-2 font-semibold text-[#f5c518]">
              It&apos;s a Sacred Script: your Divine Manifestation Script.
            </p>
            <p className="mt-2">👉 A call to finally break the blocks…</p>
            <p>👉 A spiritual command to open the paths…</p>
            <p className="mt-2 font-semibold text-[#f5c518]">
              And now… all that&apos;s left… is your decision.
            </p>
          </StoryCard>

          <StoryCard>
            <p>What you&apos;ll do now… is a step of faith…</p>
            <p>👉 A symbolic gesture…</p>
            <p>👉 A Seed of Faith.</p>
            <p>👉 A gesture that says to the Universe… and to God:</p>
            <p className="mt-2 italic">
              “I am ready… and I choose to live the best that the Lord has for me.”
            </p>
            <p className="mt-3">So now… the decision… Is entirely in your hands.</p>
          </StoryCard>

          <StoryCard>
            <p>No matter which seed you choose…</p>
            <p>
              Your Divine Manifestation Script will be created and delivered directly to your email.
            </p>
            <p className="mt-3">👇 Click… choose your seed…</p>
            <p>👉 Unlock your Divine Manifestation Script</p>
          </StoryCard>

          <section className="rounded-2xl border border-[#e6b325] bg-[#10160f]/80 px-4 py-5 text-sm leading-relaxed">
            <h2 className="text-center font-serif text-xl font-semibold text-[#f6d978]">
              What you receive
            </h2>
            <p className="mt-3 text-neutral-200">
              Each seed is a digital prayer kit. You get the number of prayers listed on the kit you
              choose — 60, 120, 180 or 240 — plus the bonuses on that kit. Delivery is instant
              digital access by download link after checkout. Nothing is shipped. There is no
              subscription.
            </p>
          </section>

          {seedsReady ? (
            <div className="flex flex-col gap-4" data-testid="seed-choices">
              <h2 className="text-center font-serif text-2xl font-semibold text-white">
                Make your choice
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                {KIT_OFFERS.slice(0, 3).map((kit) => (
                  <KitCard key={kit.id} kit={kit} />
                ))}
              </div>
              <div className="mx-auto w-full max-w-sm">
                {KIT_OFFERS[3] ? <KitCard kit={KIT_OFFERS[3]} /> : null}
              </div>
            </div>
          ) : null}

          <section className="rounded-2xl border border-[#e6b325] bg-[#14180c] px-4 py-5 text-center">
            <h2 className="font-serif text-xl font-semibold text-[#f6d978]">
              60-day money-back guarantee
            </h2>
            <p className="mt-2 text-sm text-neutral-200">
              If this digital prayer kit is not right for you, request a full refund within 60 days
              of purchase. Refunds are handled by the checkout provider. Contact{" "}
              <a
                href="mailto:support.fakko.solutions@gmail.com"
                className="underline text-[#f5c518]"
              >
                support.fakko.solutions@gmail.com
              </a>
              . Read the{" "}
              <a href="/refund" className="underline text-[#f5c518]">
                60-day refund policy
              </a>
              .
            </p>
          </section>
        </main>

        <DsQuietFooter note="Payments are processed securely by the checkout provider. Digital products only — nothing is shipped." />
      </div>
    </div>
  );
}
