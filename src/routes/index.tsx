import { createFileRoute } from "@tanstack/react-router";
import { BookCard } from "@/components/store/BookCard";
import { STORE_BOOKS } from "@/components/store/catalog";
import { VENDEPAY_PAYMENTS_COPY } from "@/lib/vendepay-links";
import { SITE_URL } from "@/lib/site";

const TITLE = "My Faith Sanctuary — Christian Devotional E-books";
const DESC =
  "Digital Christian prayer books and devotional PDF collections. One-time prices, instant download, members area access, and a 30-day refund policy.";
const SUPPORT_EMAIL = "support.fakko.solutions@gmail.com";
const WHITE_PAGE_FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap";

export const Route = createFileRoute("/")({
  component: WhitePage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: `${SITE_URL}/` },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: WHITE_PAGE_FONTS },
    ],
  }),
});

const STEPS = [
  {
    title: "1. Choose a collection",
    text: "Pick Seed, Roots, Harvest or Legacy. Every price is a one-time payment in USD. There is no subscription.",
  },
  {
    title: "2. Pay on the secure checkout",
    text: "Checkout opens on this site and is processed by VendePay. You can review the collection and price before paying.",
  },
  {
    title: "3. Download and open the members area",
    text: "After payment, the PDF files and members-area link are sent to the email used at checkout. No shipping is involved.",
  },
];

const FAQ = [
  {
    q: "What do I receive after I pay?",
    a: "You receive the PDF prayer guide for the collection you chose, the extra PDF guides listed on that collection, three free bonus PDFs, and access to the members area. Larger collections also include the daily prayer audios.",
  },
  {
    q: "Are these physical books?",
    a: "No. Every product on this page is a digital download. Nothing is printed or shipped.",
  },
  {
    q: "Is the price a subscription?",
    a: "No. Seed is $27, Roots is $47, Harvest is $77 and Legacy is $100. Each price is charged once.",
  },
  {
    q: "How do I get the files?",
    a: "Use the email address entered at checkout. The download links and members-area access are sent there after payment is confirmed.",
  },
  {
    q: "Can I request a refund?",
    a: "Yes. If a collection is not right for you, request a refund within 30 days of purchase. See the refund policy for the steps.",
  },
  {
    q: "Who processes the payment?",
    a: "Payments are processed securely by VendePay. My Faith Sanctuary does not store full card numbers on this website.",
  },
];

function WhitePage() {
  return (
    <div className="min-h-screen bg-[#f7f1e6] font-[Manrope,sans-serif] text-[#2b2416]">
      <header className="border-b border-[#e4d7bf] bg-[#fffaf1]">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4" aria-label="Main">
          <a href="/" className="flex items-center gap-2 font-['Cormorant_Garamond',serif] text-xl font-semibold">
            <img src="/logo.png" alt="" width={32} height={32} className="h-8 w-8 rounded" />
            My Faith Sanctuary
          </a>
          <div className="flex flex-wrap gap-5 text-sm text-[#6f5b3e]">
            <a href="#catalog" className="hover:text-[#2b2416]">Collections</a>
            <a href="#faq" className="hover:text-[#2b2416]">FAQ</a>
            <a href="/support" className="hover:text-[#2b2416]">Support</a>
            <a href="/faith-app" className="hover:text-[#2b2416]">Members Area</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-3xl px-5 py-16 text-center md:py-20">
          <p className="mb-3 text-sm uppercase tracking-[0.22em] text-[#8a6840]">Christian devotional library</p>
          <h1 className="font-['Cormorant_Garamond',serif] text-4xl font-semibold leading-tight md:text-5xl">
            Prayer books and devotional e-books, delivered as instant PDF downloads
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[#5c4c34]">
            My Faith Sanctuary publishes digital prayer collections for personal devotion. Each collection lists the files included, the one-time price, and how delivery works.
          </p>
          <a href="#catalog" className="mt-8 inline-block rounded-lg bg-[#a67c42] px-6 py-3 font-semibold text-[#fff9eb] hover:opacity-90">
            View the collections
          </a>
        </section>

        <section id="catalog" className="mx-auto max-w-6xl px-5 pb-16" aria-labelledby="catalog-title">
          <h2 id="catalog-title" className="mb-3 font-['Cormorant_Garamond',serif] text-3xl font-semibold">Collections and prices</h2>
          <p className="mb-8 max-w-3xl text-sm leading-relaxed text-[#5c4c34]">
            Seed of Faith is $27, Roots of Faith is $47, Harvest of Faith is $77 and Legacy of Faith is $100. Each collection is a one-time digital purchase.
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {STORE_BOOKS.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>

        <section className="border-y border-[#e4d7bf] bg-[#fffaf1]">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="mb-8 font-['Cormorant_Garamond',serif] text-3xl font-semibold">How digital delivery works</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.title} className="rounded-2xl border border-[#e4d7bf] bg-[#f7f1e6] p-6">
                  <h3 className="mb-2 font-semibold">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-[#5c4c34]">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 py-16 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e4d7bf] bg-[#fffaf1] p-6">
            <h2 className="mb-2 font-['Cormorant_Garamond',serif] text-2xl font-semibold">30-day refund policy</h2>
            <p className="text-sm leading-relaxed text-[#5c4c34]">
              If a collection is not right for you, request a refund within 30 days of purchase. Read the{" "}
              <a href="/refund" className="underline">refund policy</a> for the details.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4d7bf] bg-[#fffaf1] p-6">
            <h2 className="mb-2 font-['Cormorant_Garamond',serif] text-2xl font-semibold">Customer support</h2>
            <p className="text-sm leading-relaxed text-[#5c4c34]">
              Questions about an order or download? Use the <a href="/support" className="underline">support page</a> or email{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">{SUPPORT_EMAIL}</a>. We reply within 24 hours.
            </p>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-5 pb-16" aria-labelledby="faq-title">
          <h2 id="faq-title" className="mb-6 font-['Cormorant_Garamond',serif] text-3xl font-semibold">Frequently asked questions</h2>
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="rounded-2xl border border-[#e4d7bf] bg-[#fffaf1] p-5">
                <summary className="cursor-pointer font-semibold">{item.q}</summary>
                <p className="mt-3 text-sm leading-relaxed text-[#5c4c34]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e4d7bf] bg-[#fffaf1]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-[#6f5b3e]">
          <p>© 2026 My Faith Sanctuary. Digital products only — nothing is shipped. {VENDEPAY_PAYMENTS_COPY}</p>
          <p>
            Support: <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">{SUPPORT_EMAIL}</a>
          </p>
          <nav className="flex flex-wrap gap-4" aria-label="Legal">
            <a href="/refund" className="hover:text-[#2b2416]">Refund Policy</a>
            <a href="/support" className="hover:text-[#2b2416]">Support</a>
            <a href="/privacy" className="hover:text-[#2b2416]">Privacy Policy</a>
            <a href="/terms" className="hover:text-[#2b2416]">Terms of Service</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
