import { rememberCheckoutOrigin } from "@/lib/checkout-back";
import { offerCheckoutPath } from "@/lib/vendepay-links";
import { rememberVendePayPending, rememberVendePayVisit } from "@/lib/vendepay-session";
import type { StoreBook } from "./catalog";

export interface BookCardProps { readonly book: StoreBook }

function whitePageCheckoutPath(plan: string): string {
  if (typeof window === "undefined") return offerCheckoutPath(plan);
  return offerCheckoutPath(plan, window.location.search);
}

/** Product card with clear price, delivered files and a direct checkout link. */
export function BookCard({ book }: BookCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-[#e4d7bf] bg-[#fffaf1] text-[#2b2416] shadow-sm">
      <img src={book.cover} alt={`Cover of ${book.title}`} width={480} height={480} loading="lazy" className="aspect-square w-full object-cover" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <span className="w-fit rounded-full bg-[#f3e6c8] px-3 py-1 text-xs font-medium text-[#6b5428]">PDF e-books · instant download</span>
        <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-semibold leading-snug">{book.title}</h3>
        <p className="text-sm text-[#6f5b3e]">{book.kitName}</p>
        <p className="text-sm leading-relaxed text-[#5c4c34]">{book.description}</p>
        <ul className="space-y-1.5 text-sm text-[#3f3424]">
          {book.includes.map((item) => (
            <li key={item} className="flex gap-2">
              <span aria-hidden="true" className="text-[#a67c42]">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-2xl font-bold">${book.price}<span className="ml-1 text-xs font-normal text-[#6f5b3e]">USD · one-time</span></span>
          <a
            href={whitePageCheckoutPath(book.plan)}
            onClick={() => {
              rememberCheckoutOrigin(window.location.href);
              rememberVendePayVisit(window.location.search);
              rememberVendePayPending("front");
            }}
            className="rounded-lg bg-[#a67c42] px-4 py-2 text-sm font-semibold text-[#fff9eb] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[#a67c42]"
          >
            Buy now
          </a>
        </div>
      </div>
    </article>
  );
}
