import type { ReactNode } from "react";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="font-serif text-3xl font-semibold">{title}</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground">
          {children}
        </div>
        <nav className="mt-10 flex flex-wrap gap-4 border-t border-border pt-6 text-sm">
          <a href="/" className="underline">
            Quiz
          </a>
          <a href="/offer" className="underline">
            Offer
          </a>
          <a href="/ds/refund" className="underline">
            Refunds
          </a>
          <a href="/support" className="underline">
            Support
          </a>
        </nav>
      </main>
    </div>
  );
}
