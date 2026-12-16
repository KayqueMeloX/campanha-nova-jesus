import type { PrayerCount } from "@/lib/prayer-tiers";

/**
 * Front-offer kits: single source for the names, contents and free bonus shown on the
 * offer pages and delivered after payment, so the page never promises more than is sent.
 */
export type KitAmount = "27" | "47" | "77" | "100";

export interface OfferKit {
  amt: KitAmount;
  price: string;
  /** Benefit-led name shown to the buyer. */
  name: string;
  /** Short heading shown on the offer page card. */
  title: string;
  /** Optional ribbon over the card image; must stay a claim we can stand behind. */
  badge?: string;
  prayers: PrayerCount;
  /** How long the kit lasts at one prayer a day. */
  rhythm: string;
  /** Product name to paste in Mundpay; must keep "<N> Sacred Prayers" so the webhook identifies the tier. */
  mundpayName: string;
  img: string;
  fallback: string;
}

export const OFFER_KITS: readonly OfferKit[] = [
  { amt: "27", price: "$27", name: "Essential Blessing Kit", title: "Seed of Faith", prayers: 60, rhythm: "Two months of daily prayer", mundpayName: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)", img: "/seed-of-faith-27.jpg", fallback: "/seed-of-fath-27.jpg" },
  { amt: "47", price: "$47", name: "Family & Provision Kit", title: "Roots of Faith", prayers: 120, rhythm: "Four months of daily prayer", mundpayName: "Seed of Faith — Family & Provision Kit (120 Sacred Prayers + Bonus)", img: "/seed-of-faith47.jpg", fallback: "/seed-of-faith47.jpg" },
  { amt: "77", price: "$77", name: "Restoration Kit", title: "Harvest of Faith", badge: "Recommended", prayers: 180, rhythm: "Six months of daily prayer", mundpayName: "Seed of Faith — Restoration Kit (180 Sacred Prayers + Bonus)", img: "/seed-of-fath-77.jpg", fallback: "/seed-of-fath-77.jpg" },
  { amt: "100", price: "$100", name: "Complete Kingdom Kit", title: "Legacy of Faith", prayers: 240, rhythm: "Eight months of daily prayer", mundpayName: "Seed of Faith — Complete Kingdom Kit (240 Sacred Prayers + Bonus)", img: "/seed-of-faith-100.jpg", fallback: "/seed-of-faith-100.jpg" },
];

export interface KitBonus { title: string; summary: string; pdf: string }

/** Free bonus guides (PDF) emailed with every kit. Each file must exist in /media/ebooks. */
export const KIT_BONUSES: readonly KitBonus[] = [
  { title: "Midnight Peace Prayers", summary: "14 night prayers for anxious and sleepless nights", pdf: "Midnight-Peace-Prayers.pdf" },
  { title: "21-Day Provision Declarations", summary: "A daily verse, declaration and small step about provision", pdf: "21-Day-Provision-Declarations.pdf" },
  { title: "Faith Daily Sanctuary", summary: "30 morning devotionals, SOS prayers and an answered-prayer journal", pdf: "Faith-Daily-Sanctuary-Devotional.pdf" },
];

export interface AppFeature { title: string; summary: string }

/** What the members web app already unlocks for every buyer; names match the app's own screens. */
export const APP_FEATURES: readonly AppFeature[] = [
  { title: "21-Day Activation Journey", summary: "A guided step for each day" },
  { title: "Midnight War Room", summary: "Prayers and calming audio for fear and sleepless nights" },
  { title: "5-Minute Morning Sacred Ritual", summary: "Timer, decree and breathwork to start the day" },
  { title: "Guided Prayer Audios", summary: "Listen and pray along on your phone" },
  { title: "Daily Archangel Word", summary: "A new word and blessing to draw each day" },
  { title: "Certificate of Divine Covenant", summary: "A keepsake with your name" },
];

export function kitFor(amt: string | null | undefined): OfferKit | undefined {
  return OFFER_KITS.find((k) => k.amt === amt);
}

export interface KitGuide { title: string; pdf: string; /** Smallest kit (by prayer count) that includes it. */ from: PrayerCount }

/** Guides the offer page promises, by kit. Each file must exist in /media/ebooks; built by scripts/build-offer-deliverables.py. */
export const KIT_GUIDES: readonly KitGuide[] = [
  { title: "Faith & Abundance Blueprint", pdf: "Faith-and-Abundance-Blueprint.pdf", from: 60 },
  { title: "Family Reflection Guide", pdf: "Family-Reflection-Guide.pdf", from: 180 },
  { title: "Family Devotional Collection", pdf: "Family-Devotional-Collection.pdf", from: 240 },
];

/** Smallest kit that includes the 7 devotional prayer audios (the $47 kit). */
export const AUDIOS_FROM: PrayerCount = 120;

export interface DevotionalAudio { day: number; title: string; file: string }

/** The 7 daily devotional prayer audios; each file must exist in /media/audio. */
export const DEVOTIONAL_AUDIOS: readonly DevotionalAudio[] = [
  "A Morning of Surrender", "Peace Over Worry", "A Prayer for Your Family", "Daily Provision",
  "Health and Strength", "Freedom and Forgiveness", "A Heart of Thanksgiving",
].map((title, i) => ({ day: i + 1, title, file: `devotional-prayer-day-${i + 1}.mp3` }));

export function kitGuidesFor(prayers: PrayerCount): KitGuide[] {
  return KIT_GUIDES.filter((g) => prayers >= g.from);
}

export interface KitLink { title: string; path: string }

/** Pages (not files) a kit unlocks: the personal Script for every kit, the audios from the $47 kit. */
export function kitLinksFor(prayers: PrayerCount, buyerName?: string): KitLink[] {
  const first = (buyerName ?? "").trim().split(/\s+/)[0]?.replace(/[^\p{L}'-]/gu, "").slice(0, 30) ?? "";
  const links: KitLink[] = [{ title: "Your Personal Faith Script", path: first ? `/my-script?name=${encodeURIComponent(first)}` : "/my-script" }];
  if (prayers >= AUDIOS_FROM) links.push({ title: "7 Daily Devotional Prayer Audios (MP3)", path: "/prayer-audios" });
  return links;
}
