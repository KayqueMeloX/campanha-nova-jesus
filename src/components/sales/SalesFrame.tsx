import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

import { whopCheckout, type CheckoutKitKey } from "@/config/whop-checkout";
import { withTrackingQuery } from "@/lib/checkout-link";

const SUPPORT_EMAIL = "support.fakko.solutions@gmail.com";

const GUARANTEE_LINE =
  "60-day money-back guarantee. You can request a full refund within 60 days of the purchase date.";

export function SalesFrame({ children }: { children: ReactNode }) {
  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <nav
          className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-4"
          aria-label="Kit pages"
        >
          <a href="/ds" className="font-serif text-lg font-semibold">
            Seed of Faith
          </a>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <a href="/ds#kits" className="hover:text-foreground">
              Kits
            </a>
            <a href="/ds#guarantee" className="hover:text-foreground">
              Guarantee
            </a>
            <a href="/ds#faq" className="hover:text-foreground">
              FAQ
            </a>
            <a href="/ds#contact" className="hover:text-foreground">
              Contact
            </a>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-3xl space-y-4 px-5 py-8 text-sm text-muted-foreground">
          <p>Payments are processed securely by the checkout provider.</p>
          <nav className="flex flex-wrap gap-4" aria-label="Legal">
            <a href="/terms" className="hover:text-foreground">
              Terms
            </a>
            <a href="/privacy" className="hover:text-foreground">
              Privacy
            </a>
            <a href="/refund" className="hover:text-foreground">
              Refund
            </a>
            <a href="/imprint" className="hover:text-foreground">
              Imprint
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-foreground">
              Contact
            </a>
          </nav>
          <p>© 2026 Seed of Faith. Digital products. Nothing is shipped.</p>
        </div>
      </footer>
    </div>
  );
}

const buyClassName =
  "inline-block rounded-lg bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground";

export function KitBuyButton({ kitKey, price }: { kitKey: CheckoutKitKey; price: number }) {
  const search = useRouterState({ select: (state) => state.location.searchStr });
  const href = withTrackingQuery(whopCheckout[kitKey], search);
  const label = `Buy for $${price}`;

  if (!href) {
    return (
      <button type="button" className={`${buyClassName} cursor-not-allowed opacity-50`} disabled>
        {label}
      </button>
    );
  }

  return (
    <a href={href} className={`${buyClassName} hover:opacity-90`}>
      {label}
    </a>
  );
}

export function OrderBox({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 space-y-3 rounded-xl border-2 border-primary p-4">
      <h3 className="text-sm font-semibold">Order</h3>
      <p className="text-sm font-semibold">{GUARANTEE_LINE}</p>
      {children}
    </div>
  );
}
