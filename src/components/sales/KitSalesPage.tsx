import { KitBuyButton, OrderBox, SalesFrame } from "@/components/sales/SalesFrame";
import type { CheckoutKitKey } from "@/config/whop-checkout";

const DELIVERY =
  "After purchase, the download link is emailed to the address used at checkout. Nothing is shipped.";

const INCLUDED_GUIDES = [
  "Midnight Peace Prayers (PDF) — 14 written night prayers",
  "21-Day Provision Declarations (PDF) — a verse and a short written declaration for each of 21 days",
  "Faith Daily Sanctuary Devotional (PDF) — 30 short morning readings",
] as const;

const BLUEPRINT = "Faith & Abundance Blueprint (PDF) — a written reading guide";
const AUDIOS = "7 devotional audio files (MP3)";

interface KitOffer {
  key: CheckoutKitKey;
  name: string;
  price: number;
  summary: string;
  format: string;
  includes: readonly string[];
}

const PDF_GUIDES = "Digital PDF prayer guides.";
const PDF_AND_AUDIO = "Digital PDF prayer guides and MP3 audio.";

const KITS: readonly KitOffer[] = [
  {
    key: "seed",
    name: "Seed of Faith Essential Blessing Kit",
    price: 27,
    summary: "60 written prayers. One payment of $27.",
    format: PDF_GUIDES,
    includes: ["60 Sacred Prayers (PDF e-book)", BLUEPRINT, ...INCLUDED_GUIDES],
  },
  {
    key: "roots",
    name: "Family and Provision Kit",
    price: 47,
    summary: "120 written prayers, plus audio. One payment of $47.",
    format: PDF_AND_AUDIO,
    includes: ["120 Sacred Prayers (PDF e-book)", BLUEPRINT, ...INCLUDED_GUIDES, AUDIOS],
  },
  {
    key: "harvest",
    name: "Restoration Kit",
    price: 77,
    summary: "180 written prayers, a family guide, and audio. One payment of $77.",
    format: PDF_AND_AUDIO,
    includes: [
      "180 Sacred Prayers (PDF e-book)",
      BLUEPRINT,
      "Family Reflection Guide (PDF)",
      ...INCLUDED_GUIDES,
      AUDIOS,
    ],
  },
  {
    key: "legacy",
    name: "Complete Kingdom Kit",
    price: 100,
    summary: "240 written prayers, family guides, and audio. One payment of $100.",
    format: PDF_AND_AUDIO,
    includes: [
      "240 Sacred Prayers (PDF e-book)",
      BLUEPRINT,
      "Family Reflection Guide (PDF)",
      "Family Devotional Collection (PDF)",
      ...INCLUDED_GUIDES,
      AUDIOS,
    ],
  },
];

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
    a: "After payment, the checkout provider emails the download link to the address you entered at checkout. The receipt page also shows that link.",
  },
  {
    q: "Who charges my card?",
    a: "Payments are processed securely by the checkout provider. This site does not store your card number.",
  },
  {
    q: "Can I get a refund?",
    a: "Yes. Every product on this page has a 60-day money-back guarantee, counted from the purchase date. See the refund policy.",
  },
];

export function KitSalesPage() {
  return (
    <SalesFrame>
      <p className="text-sm uppercase tracking-widest text-muted-foreground">
        Digital devotional downloads
      </p>
      <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight">
        Seed of Faith prayer guides
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Written prayer guides in PDF, sold as four kits. You pay once, in US dollars, on a secure
        checkout page. After purchase, the download link is emailed to you. Nothing is shipped.
        Payments are processed securely by the checkout provider. You can request a full refund
        within 60 days of the purchase date.
      </p>

      <section className="mt-10" aria-labelledby="kits-title">
        <h2 id="kits-title" className="font-serif text-2xl font-semibold">
          The four kits
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose one kit. The price on the button is the price of that product.
        </p>
        <div id="kits" className="mt-6 space-y-6">
          {KITS.map((kit) => (
            <KitCard key={kit.key} kit={kit} />
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="delivery-title">
        <h2 id="delivery-title" className="font-serif text-2xl font-semibold">
          How delivery works
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            Choose a kit and pay on the secure checkout page. The price on the button is the price
            of that product.
          </li>
          <li>The checkout provider shows your receipt with the download link.</li>
          <li>The same download link is emailed to the address used at checkout.</li>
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
          You can request a full refund within 60 days of the purchase date. The checkout provider
          issues the refund to the original payment method. The same guarantee is printed in each
          order box above. Details are on the{" "}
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
          <a className="underline" href="mailto:support.fakko.solutions@gmail.com">
            support.fakko.solutions@gmail.com
          </a>
          . We reply within 24 hours.
        </p>
      </section>
    </SalesFrame>
  );
}

function KitCard({ kit }: { kit: KitOffer }) {
  return (
    <article className="rounded-xl border border-border p-5">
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
          <strong>Delivery:</strong> {DELIVERY}
        </p>
      </div>
      <OrderBox>
        <KitBuyButton kitKey={kit.key} price={kit.price} />
      </OrderBox>
    </article>
  );
}
