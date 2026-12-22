import { AUDIOS_FROM, KIT_BONUSES, OFFER_KITS, kitGuidesFor, type OfferKit } from "@/lib/offer-kits";

/** Digital titles shown on the public White Page. `plan` is the /checkout plan key. */
export interface StoreBook {
  readonly id: string;
  readonly title: string;
  readonly kitName: string;
  readonly description: string;
  readonly price: number;
  readonly plan: OfferKit["amt"];
  readonly cover: string;
  readonly includes: readonly string[];
}

function includesFor(kit: OfferKit): string[] {
  const items = [
    `${kit.prayers} Sacred Prayers PDF guide`,
    ...kitGuidesFor(kit.prayers).map((guide) => `${guide.title} PDF`),
    ...KIT_BONUSES.map((bonus) => `Free bonus: ${bonus.title} PDF`),
    "Members area access in the browser",
  ];
  if (kit.prayers >= AUDIOS_FROM) items.push("7 daily devotional prayer audios");
  return items;
}

function descriptionFor(kit: OfferKit): string {
  return `${kit.title} is a digital prayer library: a ${kit.prayers}-prayer PDF, the guides included with this collection, three free bonus PDFs, and access to the members area. Instant download after payment.`;
}

export const STORE_BOOKS: readonly StoreBook[] = OFFER_KITS.map((kit) => ({
  id: `kit-${kit.amt}`,
  title: `${kit.title} — ${kit.prayers} Sacred Prayers`,
  kitName: kit.name,
  description: descriptionFor(kit),
  price: Number(kit.amt),
  plan: kit.amt,
  cover: kit.img,
  includes: includesFor(kit),
}));
