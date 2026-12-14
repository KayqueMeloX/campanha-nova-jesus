import type { ReactNode } from "react";

export function LegalPage({
  title,
  children,
  refundHref = "/ds/refund",
  kitsHref,
}: {
  title: string;
  children: ReactNode;
  /** Existing funnel pages keep /ds/refund. The kit page links to /refund. */
  refundHref?: string;
  kitsHref?: string;
}) {
  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="font-serif text-3xl font-semibold">{title}</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground">
          {children}
        </div>
        <nav className="mt-10 flex flex-wrap gap-4 border-t border-border pt-6 text-sm">
          {kitsHref ? (
            <>
              <a href={kitsHref} className="underline">
                Kits
              </a>
              <a href="/terms" className="underline">
                Terms
              </a>
              <a href="/privacy" className="underline">
                Privacy
              </a>
              <a href={refundHref} className="underline">
                Refund
              </a>
              <a href="/imprint" className="underline">
                Imprint
              </a>
            </>
          ) : (
            <>
              <a href="/" className="underline">
                Quiz
              </a>
              <a href="/offer" className="underline">
                Offer
              </a>
              <a href={refundHref} className="underline">
                Refunds
              </a>
              <a href="/support" className="underline">
                Support
              </a>
            </>
          )}
        </nav>
      </main>
    </div>
  );
}
