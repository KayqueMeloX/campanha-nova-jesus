import { whopCheckout } from "@/config/whop-checkout";
import {
  CHECKOUT_LINE,
  EMAIL_DELIVERY,
  GUARANTEE_LINE,
  SUPPORT_EMAIL,
} from "@/components/white-sales/copy";
import { WhiteBuyButton, WhiteFrame } from "@/components/white-sales/WhiteFrame";

const READING_GUIDES = [
  "Faith & Abundance Blueprint (PDF), a written reading guide",
  "Midnight Peace Prayers (PDF), 14 written night prayers",
  "21-Day Provision Declarations (PDF), a verse and a short written declaration for each of 21 days",
  "Faith Daily Sanctuary Devotional (PDF), 30 short morning readings",
] as const;

const AUDIO = "7 devotional audio files (MP3)";

const KITS = [
  {
    key: "seed",
    price: 27,
    name: "Seed of Faith Essential Blessing Kit",
    summary: "One payment of $27. 60 written prayers in PDF.",
    format: "Digital PDF prayer guides.",
    includes: ["60 Sacred Prayers (PDF e-book)", ...READING_GUIDES],
  },
  {
    key: "roots",
    price: 47,
    name: "Family and Provision Kit",
    summary: "One payment of $47. 120 written prayers in PDF, plus audio.",
    format: "Digital PDF prayer guides and MP3 audio.",
    includes: ["120 Sacred Prayers (PDF e-book)", ...READING_GUIDES, AUDIO],
  },
  {
    key: "harvest",
    price: 77,
    name: "Restoration Kit",
    summary: "One payment of $77. 180 written prayers in PDF, a family guide, plus audio.",
    format: "Digital PDF prayer guides and MP3 audio.",
    includes: [
      "180 Sacred Prayers (PDF e-book)",
      "Faith & Abundance Blueprint (PDF), a written reading guide",
      "Family Reflection Guide (PDF)",
      "Midnight Peace Prayers (PDF), 14 written night prayers",
      "21-Day Provision Declarations (PDF), a verse and a short written declaration for each of 21 days",
      "Faith Daily Sanctuary Devotional (PDF), 30 short morning readings",
      AUDIO,
    ],
  },
  {
    key: "legacy",
    price: 100,
    name: "Complete Kingdom Kit",
    summary: "One payment of $100. 240 written prayers in PDF, two family guides, plus audio.",
    format: "Digital PDF prayer guides and MP3 audio.",
    includes: [
      "240 Sacred Prayers (PDF e-book)",
      "Faith & Abundance Blueprint (PDF), a written reading guide",
      "Family Reflection Guide (PDF)",
      "Family Devotional Collection (PDF)",
      "Midnight Peace Prayers (PDF), 14 written night prayers",
      "21-Day Provision Declarations (PDF), a verse and a short written declaration for each of 21 days",
      "Faith Daily Sanctuary Devotional (PDF), 30 short morning readings",
      AUDIO,
    ],
  },
] as const satisfies readonly {
  key: keyof typeof whopCheckout;
  price: number;
  name: string;
  summary: string;
  format: string;
  includes: readonly string[];
}[];

const FAQ = [
  {
    q: "What am I buying?",
    a: "A digital prayer kit: PDF files, and MP3 audio on the $47, $77 and $100 kits. Nothing is shipped. You can read or play the files on a phone, tablet or computer.",
  },
  {
    q: "What do the four kits cost?",
    a: "Seed of Faith Essential Blessing Kit $27 (60 prayers). Family and Provision Kit $47 (120 prayers). Restoration Kit $77 (180 prayers). Complete Kingdom Kit $100 (240 prayers). Each price is a single payment in USD. There is no subscription.",
  },
  {
    q: "When do I receive the files?",
    a: "After payment, the download link is emailed to the address you entered at checkout. Nothing is shipped.",
  },
  {
    q: "Who charges my card?",
    a: `${CHECKOUT_LINE} We do not store your card number.`,
  },
  {
    q: "Can I get a refund?",
    a: "Yes. Every product on this page has a 60-day money-back guarantee, counted from the purchase date. See the refund policy.",
  },
] as const;

export function WhiteSalesPage() {
  return (
    <WhiteFrame>
      <div data-testid="white-sales-page">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">
          Digital devotional downloads
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight">
          Seed of Faith prayer guides
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Written prayer guides in PDF, sold as four kits. You pay once, in US dollars, on the
          checkout page. After purchase, the download link is emailed to you. Nothing is shipped.{" "}
          {GUARANTEE_LINE}
        </p>

        <section className="mt-10" aria-labelledby="kits-title">
          <h2 id="kits-title" className="font-serif text-2xl font-semibold">
            The four kits
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose one kit. Each button opens that kit’s checkout page. The price on the button is
            the price of that kit.
          </p>
          <div id="kits" className="mt-6 space-y-6">
            {KITS.map((kit) => (
              <article key={kit.key} className="rounded-xl border border-border p-5">
                <h3 className="font-serif text-xl font-semibold">{kit.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{kit.summary}</p>
                <p className="mt-4 text-3xl font-semibold">
                  ${kit.price}{" "}
                  <span className="text-base font-normal text-muted-foreground">USD, one time</span>
                </p>
                <div className="mt-4 space-y-3 text-sm">
                  <p>
                    <strong>Format:</strong> {kit.format}
                  </p>
                  <div>
                    <p className="font-semibold">What you receive</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                      {kit.includes.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <p>
                    <strong>Delivery:</strong> {EMAIL_DELIVERY}
                  </p>
                </div>
                <div className="mt-4 space-y-3 rounded-xl border-2 border-primary p-4">
                  <h3 className="text-sm font-semibold">Order</h3>
                  <p className="text-sm font-semibold">{GUARANTEE_LINE}</p>
                  <WhiteBuyButton
                    checkoutUrl={whopCheckout[kit.key]}
                    price={kit.price}
                    kitKey={kit.key}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10" aria-labelledby="delivery-title">
          <h2 id="delivery-title" className="font-serif text-2xl font-semibold">
            How delivery works
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>
              Choose a kit and pay on the checkout page. The price on the button is the price of
              that product.
            </li>
            <li>The checkout page confirms the order.</li>
            <li>
              The download link is emailed to the address used at checkout. Nothing is shipped.
            </li>
          </ol>
        </section>

        <section
          id="guarantee"
          className="mt-10 rounded-xl border border-border p-5"
          aria-labelledby="guarantee-title"
        >
          <h2 id="guarantee-title" className="font-serif text-2xl font-semibold">
            60-day money-back guarantee
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {GUARANTEE_LINE} Refunds are returned to the original payment method. The same guarantee
            is printed in each order box above. Details are on the{" "}
            <a href="/refund" className="underline">
              refund policy
            </a>
            .
          </p>
        </section>

        <section id="faq" className="mt-10" aria-labelledby="faq-title">
          <h2 id="faq-title" className="font-serif text-2xl font-semibold">
            Questions
          </h2>
          <dl className="mt-4 space-y-4">
            {FAQ.map((item) => (
              <div key={item.q} className="rounded-xl border border-border p-4">
                <dt className="font-semibold">{item.q}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="contact" className="mt-10" aria-labelledby="contact-title">
          <h2 id="contact-title" className="font-serif text-2xl font-semibold">
            Contact
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Questions about an order or a download: email{" "}
            <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            . We reply within 24 hours.
          </p>
        </section>
      </div>
    </WhiteFrame>
  );
}
