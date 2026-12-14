import {
  CHECKOUT_LINE,
  GUARANTEE_LINE,
  SELLER,
  SUPPORT_EMAIL,
} from "@/components/white-sales/copy";

export function TermsContent() {
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Terms of sale</h1>
      <p className="mt-2 text-sm text-muted-foreground">Digital prayer guides sold on this site.</p>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">The products</h2>
        <p>
          We sell digital files: PDF prayer guides and, on some kits, MP3 audio. Nothing is shipped.
          The sales page lists the price and the files for each kit. Each price is a single payment
          in USD. These products are not a subscription.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Payment</h2>
        <p>
          {CHECKOUT_LINE} The checkout page charges the card, shows the receipt, and the download
          link is emailed to the address used at checkout. We do not store card numbers.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">What the files are</h2>
        <p>
          The files are written prayers and readings for personal use. They are not financial,
          medical, legal or psychological advice, and they are not a promise of income, health, or
          any other result.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Refunds</h2>
        <p>
          The{" "}
          <a className="underline" href="/refund">
            refund policy
          </a>{" "}
          is a 60-day money-back guarantee.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Use of the files</h2>
        <p>The files are for your personal use. Please do not resell or redistribute them.</p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Contact</h2>
        <p>
          Email{" "}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </>
  );
}

export function PrivacyContent() {
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        How this site handles information for the digital products sold here.
      </p>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Who we are</h2>
        <p>
          {SELLER.name} is responsible for these pages. For a privacy question, email{" "}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Payments</h2>
        <p>
          {CHECKOUT_LINE} The checkout provider collects the name, email and payment details needed
          to complete the order. We do not store card numbers. The provider may send us the buyer’s
          name and email so we can help with a download or a refund.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">What these pages collect</h2>
        <p>
          The sales page does not add an advertising pixel. If the page address includes campaign
          parameters (such as utm_source or fbclid), those parameters are added to the checkout link
          so the order can be attributed. The web server may log the usual technical data for a page
          request, such as IP address, browser and the page requested.
        </p>
        <p>
          Other pages on this site may store the name you type, and a simulated balance, in your
          browser’s session storage so a later page can greet you. That information stays on your
          device for the browser session and is not sent to a server by this site.
        </p>
        <p>If you email us, we use that message to answer you.</p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Sharing and retention</h2>
        <p>
          We do not sell personal information. We keep order correspondence for as long as we need
          it to deliver a file, handle a refund, or meet a legal duty.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">Your request</h2>
        <p>
          Email us to ask for a copy of the information we hold, a correction, or deletion, and we
          will respond as the law requires. Payment records held by the checkout provider are
          requested from that provider.
        </p>
      </section>
    </>
  );
}

export function RefundContent() {
  return (
    <div data-testid="refund-page">
      <h1 className="font-serif text-3xl font-semibold">Refund policy</h1>
      <p className="mt-4 text-lg font-semibold">{GUARANTEE_LINE}</p>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">The guarantee</h2>
        <p>
          Every product sold on these pages is covered by a 60-day money-back guarantee, counted
          from the date of purchase. You can request a full refund within those 60 days.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">How a refund is paid</h2>
        <p>{CHECKOUT_LINE} A refund is returned to the original payment method.</p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif text-xl font-semibold">How to request a refund</h2>
        <p>
          Email{" "}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          . We reply within 24 hours.
        </p>
      </section>

      <p className="mt-8 text-sm">
        <a href="/ds" className="underline">
          Back to the kits
        </a>
      </p>
    </div>
  );
}

export function ImprintContent() {
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Imprint</h1>
      <p className="mt-4 text-sm leading-relaxed">{SELLER.name}</p>
      <p className="mt-3 text-sm leading-relaxed">
        {SELLER.street}
        <br />
        {SELLER.postal}
        <br />
        {SELLER.country}
      </p>
      <p className="mt-3 text-sm leading-relaxed">
        Phone:{" "}
        <a className="underline" href={SELLER.phoneHref}>
          {SELLER.phone}
        </a>
      </p>
      <p className="mt-3 text-sm leading-relaxed">
        Email:{" "}
        <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>
      </p>
      <p className="mt-6 text-sm leading-relaxed">{CHECKOUT_LINE}</p>
    </>
  );
}
