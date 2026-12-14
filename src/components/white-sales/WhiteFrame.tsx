import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

import { CHECKOUT_LINE, SUPPORT_EMAIL } from "@/components/white-sales/copy";
import { withForwardedQuery } from "@/lib/checkout-query";

export function WhiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <nav
          className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-4"
          aria-label="Sales pages"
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
          <p>{CHECKOUT_LINE}</p>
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

export function WhiteBuyButton({
  checkoutUrl,
  price,
  kitKey,
}: {
  checkoutUrl: string;
  price: number;
  kitKey: string;
}) {
  const search = useRouterState({ select: (state) => state.location.searchStr });
  const href = withForwardedQuery(checkoutUrl, search);
  const label = `Buy for $${price}`;

  if (!href) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          disabled
          aria-disabled="true"
          data-testid={`buy-${kitKey}`}
          className="inline-block w-full cursor-not-allowed rounded-lg bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground opacity-50"
        >
          {label}
        </button>
        <p className="text-sm text-muted-foreground">Checkout for this kit is not available yet.</p>
      </div>
    );
  }

  return (
    <a
      href={href}
      data-testid={`buy-${kitKey}`}
      className="inline-block w-full rounded-lg bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground hover:opacity-90"
    >
      {label}
    </a>
  );
}
