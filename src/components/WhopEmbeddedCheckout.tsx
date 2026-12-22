import { assignLocation, replaceLocation } from "@/lib/browser-nav";
import { checkoutReturnHref, installCheckoutBackGuard } from "@/lib/checkout-back";
import { checkoutLink } from "@/lib/checkout-links";
import { trackInitiateCheckout } from "@/lib/initiate-checkout";
import {
  embeddedPlanCopy,
  faithActivationReturnUrl,
  isCheckoutRetry,
  whopCheckoutAttribution,
  whopEmbedPlanId,
  withStoredTracking,
  type WhopCheckoutAttribution,
} from "@/lib/whop-embed";
import type { Appearance } from "@whop/elements";
import { Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

/** Warm light checkout inside the navy page. Gold is a Whop accent; cream is painted on the frame. */
const CHECKOUT_APPEARANCE: Appearance = {
  theme: { appearance: "light", accentColor: "gold", grayColor: "sand" },
  variables: { "--radius": "12px" },
  classes: {
    "whop-Checkout": { backgroundColor: "#fff9eb", color: "#2b2416" },
    "whop-CheckoutSummary": { backgroundColor: "#fff9eb" },
    "whop-CheckoutCollection": { backgroundColor: "#fff9eb" },
    "whop-CheckoutSellerLogo": { display: "none" },
  },
};

type ElementsReact = typeof import("@whop/elements-react");
type ElementsCore = typeof import("@whop/elements");

interface LoadedCheckout {
  WhopElements: ElementsReact["WhopElements"];
  Checkout: ElementsReact["Checkout"];
  CheckoutElement: ElementsReact["CheckoutElement"];
  elements: ReturnType<ElementsCore["loadWhop"]>;
}

interface CheckoutSession {
  returnUrl: string;
  attribution?: WhopCheckoutAttribution;
  buyerEmail?: string;
}

function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[520px] flex-col items-center justify-center gap-4 px-6 py-12"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#ead9b4] border-t-[#a67c42]" />
      <p className="text-center font-[Manrope,sans-serif] text-sm text-[#6f5b3e]">
        Preparing your secure checkout…
      </p>
    </div>
  );
}

export function WhopEmbeddedCheckout({
  tier,
  search,
}: {
  readonly tier: string;
  readonly search?: string | undefined;
}) {
  const planId = whopEmbedPlanId(tier);
  const copy = embeddedPlanCopy(tier);
  const [backHref, setBackHref] = useState("/offer");
  const [retry, setRetry] = useState(() =>
    isCheckoutRetry(
      typeof search === "string"
        ? search
        : typeof window === "undefined"
          ? ""
          : window.location.search,
    ),
  );
  const [sdk, setSdk] = useState<LoadedCheckout | null>(null);
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const tracking = withStoredTracking(window.location.search);
    const email = (tracking.get("email") ?? "").trim().toLowerCase();
    const attribution = whopCheckoutAttribution(tracking);
    const returnHref = checkoutReturnHref(tracking.toString());
    setBackHref(returnHref);
    setRetry(isCheckoutRetry(tracking.toString()));
    setSession({
      returnUrl: faithActivationReturnUrl(window.location.origin, tracking.toString(), tier),
      ...(attribution ? { attribution } : {}),
      ...(email.includes("@") && email.length <= 254 ? { buyerEmail: email } : {}),
    });
    trackInitiateCheckout(tier);
    return installCheckoutBackGuard(returnHref);
  }, [tier]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let cancelled = false;
    // Client-only: loadWhop() rejects without window, and the session must not be created during SSR.
    void Promise.all([import("@whop/elements-react"), import("@whop/elements")])
      .then(([ui, core]) => {
        if (cancelled) return;
        setSdk({
          WhopElements: ui.WhopElements,
          Checkout: ui.Checkout,
          CheckoutElement: ui.CheckoutElement,
          elements: core.loadWhop(),
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!planId || !copy) return null;

  const complete = (paymentId?: string) => {
    const tracking = withStoredTracking(window.location.search);
    assignLocation(
      faithActivationReturnUrl(window.location.origin, tracking.toString(), tier, {
        receiptId: paymentId,
      }),
    );
  };

  const hosted = checkoutLink(tier);

  return (
    <div className="relative min-h-screen bg-[#0b1224] bg-[radial-gradient(ellipse_at_top,rgba(212,175,95,0.14),transparent_58%)] text-[#f6f0e4]">
      <a
        href={backHref}
        onClick={(event) => {
          event.preventDefault();
          replaceLocation(backHref);
        }}
        className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#12192c]/90 px-3 py-1.5 font-[Manrope,sans-serif] text-sm text-[#e7edf7] shadow-sm backdrop-blur-sm hover:bg-[#1a2438] sm:left-5 sm:top-5"
      >
        <span aria-hidden="true">←</span> Back
      </a>

      <main className="mx-auto flex w-full max-w-[440px] flex-col items-center px-4 pb-10 pt-16 sm:pt-14">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[#e0c27a] bg-[#e0c27a]/10 px-3.5 py-1 font-[Manrope,sans-serif] text-[11px] font-semibold tracking-[0.16em] text-[#f0d48a]">
          <span aria-hidden="true" className="text-[#f3c34e]">
            ✦
          </span>
          COMPLETE YOUR SACRED ORDER
        </p>

        <h1 className="mt-4 text-center font-['Cormorant_Garamond',serif] text-[2rem] font-semibold leading-tight text-[#fbf6ea] sm:text-[2.35rem]">
          {copy.title}
        </h1>
        <p className="mt-2 text-center font-[Manrope,sans-serif] text-sm leading-relaxed text-[#cbbfa8] sm:text-[15px]">
          {copy.subtitle}
        </p>

        {retry ? (
          <p
            role="alert"
            className="mt-4 w-full rounded-2xl border border-[#e0c27a]/70 bg-[#3a2a12] px-4 py-3 text-center font-[Manrope,sans-serif] text-sm leading-relaxed text-[#f6e7c1]"
          >
            Your payment was not completed, so you were not charged. Please try again.
          </p>
        ) : null}

        <section
          aria-label="Secure checkout"
          className="mt-6 w-full overflow-hidden rounded-[28px] bg-[#fdf8ec] text-[#2b2416] shadow-[0_24px_70px_rgba(0,0,0,0.38)]"
        >
          <div className="bg-[#fff9eb]">
            {loadError ? (
              <div className="flex min-h-[520px] flex-col items-center justify-center gap-4 px-6 py-12 text-center">
                <p className="font-[Manrope,sans-serif] text-sm text-[#6f5b3e]">
                  The secure form could not load. You can finish this order on Whop&apos;s checkout.
                </p>
                <a
                  href={hosted}
                  className="rounded-full bg-[#a67c42] px-5 py-2.5 font-[Manrope,sans-serif] text-sm font-semibold text-[#fff9eb]"
                >
                  Continue on Whop
                </a>
              </div>
            ) : sdk && session ? (
              <EmbeddedSession
                sdk={sdk}
                planId={planId}
                tier={tier}
                session={session}
                onPayment={complete}
                onLoadError={() => setLoadError(true)}
              />
            ) : (
              <CheckoutSkeleton />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[#eadcc0] px-4 py-3.5 font-[Manrope,sans-serif] text-[13px] text-[#8a6840]">
            <span className="inline-flex items-center gap-1.5">
              <Lock aria-hidden="true" className="h-4 w-4 text-[#a67c42]" />
              256-bit SSL Encrypted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#a67c42]" />
              7-Day Money-Back Guarantee
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

function EmbeddedSession({
  sdk,
  planId,
  tier,
  session,
  onPayment,
  onLoadError,
}: {
  readonly sdk: LoadedCheckout;
  readonly planId: string;
  readonly tier: string;
  readonly session: CheckoutSession;
  readonly onPayment: (paymentId?: string) => void;
  readonly onLoadError: () => void;
}) {
  const { WhopElements, Checkout, CheckoutElement } = sdk;
  return (
    <WhopElements
      elements={sdk.elements}
      environment="production"
      appearance={CHECKOUT_APPEARANCE}
      onLoadError={onLoadError}
    >
      <Checkout
        key={`${planId}:${session.returnUrl}`}
        plan={planId}
        returnUrl={session.returnUrl}
        metadata={{ kit: tier }}
        {...(session.attribution ? { attribution: session.attribution } : {})}
        appearance={CHECKOUT_APPEARANCE}
        onComplete={(completion) => {
          if (completion.result === "payment") onPayment(completion.paymentId);
        }}
      >
        <CheckoutElement
          className="min-h-[520px] bg-[#fff9eb]"
          fallback={<CheckoutSkeleton />}
          {...(session.buyerEmail ? { buyerEmail: session.buyerEmail } : {})}
        />
      </Checkout>
    </WhopElements>
  );
}
