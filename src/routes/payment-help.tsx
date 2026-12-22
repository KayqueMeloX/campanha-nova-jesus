import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Gift, HeartHandshake, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { claimRecovery, recoveryCheckoutUrl } from "@/lib/back-redirect";
import { rememberCheckoutOrigin } from "@/lib/checkout-back";
import { KIT_BONUSES, kitFor } from "@/lib/offer-kits";

export const Route = createFileRoute("/payment-help")({
  component: PaymentHelp,
  head: () => ({ meta: [
    { title: "Seed of Faith — Payment Help & $47 Prayer Plan" },
    { name: "description", content: "Find help if your bank declined payment or you chose not to buy. Choose 120 sacred prayers for a one-time payment of $47." },
    { property: "og:title", content: "Seed of Faith — Payment Help & $47 Prayer Plan" },
    { property: "og:description", content: "Payment support and the 120-prayer guide for $47, with a 30-day money-back guarantee." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
});

/** Steps a buyer can take after a declined payment; none of them promises approval. */
const PAYMENT_TIPS: readonly string[] = [
  "Read the message from your bank and approve any verification request in your banking app.",
  "Try another card, or call your bank before trying again.",
  "If you see a pending charge, contact support before paying again.",
];

function PaymentHelp() {
  const kit = kitFor("47");
  const [checkout, setCheckout] = useState(recoveryCheckoutUrl(""));
  useEffect(() => {
    setCheckout(recoveryCheckoutUrl(window.location.search));
    try { claimRecovery(window.sessionStorage); } catch { /* Storage may be blocked. */ }
  }, []);
  const prayers = kit?.prayers ?? 120;
  const kitName = kit?.name ?? "Family & Provision Kit";

  return (
    <div className="theme-sanctuary min-h-screen bg-background bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_60%)] font-serif text-foreground">
      <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary">My Faith Sanctuary</p>

        <section aria-labelledby="recovery-heading" className="mt-6 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-primary/50 bg-primary/15 shadow-[0_0_40px_-8px_var(--primary)]">
            <HeartHandshake aria-hidden="true" className="h-7 w-7 text-primary" />
          </span>
          <h1 id="recovery-heading" className="text-balance text-3xl font-bold leading-tight sm:text-4xl">
            Did your bank decline the payment — <span className="text-primary">or did you decide not to buy?</span>
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-lg leading-relaxed">Either way, your seed is still waiting. You can choose a lighter plan today.</p>
        </section>

        <article aria-labelledby="recovery-kit" className="mt-8 overflow-hidden rounded-3xl border-2 border-primary bg-card shadow-[0_20px_70px_-25px_var(--primary)]">
          <img src={kit?.img ?? "/seed-of-faith47.jpg"} alt={`Seed of Faith $47 — ${kitName}`} width={448} height={448} fetchPriority="high" className="aspect-[4/3] w-full sm:aspect-square object-cover" />
          <div className="px-5 pb-6 pt-5">
            <div className="text-center">
              <h2 id="recovery-kit" className="text-2xl font-bold text-primary">{kitName}</h2>
              <p className="mt-2 flex items-baseline justify-center gap-2">
                <span translate="no" className="notranslate text-5xl font-bold">$47</span>
                <span className="font-sans text-sm text-muted-foreground">one-time payment</span>
              </p>
            </div>
            <ul className="mx-auto mt-5 max-w-xs space-y-2.5 font-sans text-base leading-snug">
              <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5"><BookOpen aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span><b>{prayers} Sacred Prayers</b> guide</span></li>
              <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5"><Gift aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span><b>+ {KIT_BONUSES.length} free bonus guides</b></span></li>
              <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5"><Smartphone aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span><b>+ Members app</b> with guided prayer audios</span></li>
            </ul>
            <a href={checkout} onClick={() => rememberCheckoutOrigin(window.location.href)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-4 text-center text-xl font-bold text-primary-foreground no-underline shadow-[0_10px_30px_-10px_var(--primary)] transition-transform hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:translate-y-0.5">
              Choose the <span translate="no" className="notranslate">$47</span> prayer plan <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0" />
            </a>
            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-sans text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck aria-hidden="true" className="h-4 w-4 text-primary" />30-day money-back guarantee</span>
              <span className="inline-flex items-center gap-1.5"><LockKeyhole aria-hidden="true" className="h-4 w-4 text-primary" />Secure payment · No subscription</span>
            </p>
          </div>
        </article>

        <section aria-labelledby="tips-heading" className="mt-8 rounded-2xl border border-border bg-card/60 p-5 font-sans">
          <h2 id="tips-heading" className="font-serif text-xl font-bold">Was your payment declined?</h2>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
            {PAYMENT_TIPS.map((tip, i) => (
              <li key={tip} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">{i + 1}</span>
                <span>{tip}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">Returning here does not confirm a bank decline, and a lower price does not guarantee approval.</p>
          <a href="/support" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">Contact support</a>
        </section>

        <button type="button" className="mt-6 w-full cursor-pointer py-3 font-sans text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={() => {
          if (window.history.length > 1) window.history.back();
          else window.location.replace("/quiz");
        }}>No thanks, continue back</button>

        <footer className="mt-6 flex flex-wrap justify-center gap-4 font-sans text-xs text-muted-foreground">
          <a href="/refund" className="underline">Refund policy</a><a href="/terms" className="underline">Terms</a><a href="/privacy" className="underline">Privacy</a>
        </footer>
      </main>
    </div>
  );
}
