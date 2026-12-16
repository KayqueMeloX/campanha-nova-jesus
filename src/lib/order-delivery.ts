import { KIT_BONUSES, kitGuidesFor, kitLinksFor, type KitLink } from "@/lib/offer-kits";
import type { PrayerCount } from "@/lib/prayer-tiers";
import { pdfFileFor } from "@/lib/prayer-tiers";

/** Maps a purchased item (from the thank-you URL) to its downloadable guide. Public, no login. */
export interface DeliveryItem {
  title: string; pdf: string;
  /** Guides included in the kit, on top of the main PDF. */
  guides?: readonly { title: string; pdf: string }[];
  /** Pages the kit unlocks (personal Script, prayer audios). */
  links?: readonly KitLink[];
  bonuses?: readonly { title: string; pdf: string }[];
}

function kit(prayers: PrayerCount): DeliveryItem {
  return { title: `Faith Activation – ${prayers} Daily Prayers`, pdf: pdfFileFor(prayers), guides: kitGuidesFor(prayers), links: kitLinksFor(prayers), bonuses: KIT_BONUSES };
}

const ITEMS: Record<string, DeliveryItem> = {
  "27": kit(60),
  "47": kit(120),
  "77": kit(180),
  "100": kit(240),
  activation: { title: "90-Day Faith Activation Plan", pdf: "90-Day-Faith-Activation-Plan.pdf" },
  journey: { title: "Sanctuary VIP Lifetime Pass", pdf: "Faith-Daily-Sanctuary-Devotional.pdf" },
  protection: { title: "Faith Protection Prayers", pdf: "The-7-Holy-Seals-Family-Prayer-Study.pdf" },
};

export function deliveryFor(item: string | null | undefined): DeliveryItem {
  return ITEMS[item ?? ""] ?? ITEMS["27"]!;
}
