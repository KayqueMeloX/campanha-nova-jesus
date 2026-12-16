const ASSURANCES: readonly string[] = ["📩 Delivered instantly by email", "💻 100% digital – no shipping", "🔒 Secure checkout"];

/** Short "what you receive" summary, worded as the owner chose (same as the reference offer page). */
export function OfferInfo() {
  return (
    <section id="cleanInfo" aria-label="What you receive" className="mx-auto mt-8 flex max-w-xl flex-col gap-2 font-display">
      <div className="rounded-xl border border-primary/40 bg-card p-5 text-lg font-bold leading-relaxed">
        <span className="text-primary">What you receive:</span> a personalized digital inspirational Script and the complete{" "}
        <span className="text-primary">Faith &amp; Abundance Blueprint</span> – a 200+ page biblical guide of prayers, scriptures, and daily
        declarations for every area of your life.
      </div>
      {ASSURANCES.map((label) => (
        <div key={label} className="rounded-xl border border-primary/40 bg-card/60 p-3 font-bold">{label}</div>
      ))}
      <p className="text-sm italic text-primary">
        Backed by our 30-day money-back guarantee – see our{" "}
        <a href="/refund" className="font-bold underline">Refund Policy</a>.
      </p>
    </section>
  );
}
