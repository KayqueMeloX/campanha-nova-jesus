/**
 * Order bumps: extras ticked on the main checkout. Single source for the name, file and
 * audios of each bump, so the email, the audio page and the tests never disagree.
 */
export type BumpKey = "psalm91" | "familyBlessing";

export interface BumpAudio { title: string; about: string; file: string }

export interface OrderBump {
  /** Product name to paste in Mundpay. */
  name: string;
  usd: number;
  /** PDF in /media/ebooks. */
  pdf: string;
  /** Buyer page (no login) where the audios play. */
  audioPage: { title: string; path: string };
  /** Lower-case fragments of the Mundpay product name that identify the bump. */
  nameHints: readonly string[];
}

export const PSALM91_AUDIOS: readonly BumpAudio[] = [
  { title: "Psalm 91 Spoken Over You", about: "The whole psalm, read slowly and prayed over your life and your household.", file: "psalm-91-spoken-over-you.mp3" },
  { title: "Bedtime Declarations of Peace", about: "Seven declarations for the end of the day. Close your eyes and listen.", file: "psalm-91-bedtime-declarations.mp3" },
  { title: "The 3-Minute Emergency Prayer", about: "A voice to pray with you when fear arrives and you cannot find words.", file: "psalm-91-emergency-prayer.mp3" },
];

export const FAMILY_BLESSING_AUDIOS: readonly BumpAudio[] = [
  { title: "Blessing Over Your Children & Future", about: "A gentle prayer speaking peace, wisdom, and divine protection over your children's path.", file: "family-blessing-children.mp3" },
  { title: "Prayer for Marriage, Unity & Peace at Home", about: "Invite harmony, patience, and God's calm presence into every room of your home.", file: "family-blessing-home-peace.mp3" },
  { title: "Prayer of Healing & Protection Over Loved Ones", about: "Lift up parents, family members, and dear ones for strength, health, and safe keeping.", file: "family-blessing-healing-protection.mp3" },
];

export const ORDER_BUMPS: Record<BumpKey, OrderBump> = {
  psalm91: {
    name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
    usd: 17,
    pdf: "Psalm-91-Divine-Shield-Prayer-Pack.pdf",
    audioPage: { title: "Psalm 91 Audio Companion", path: "/psalm-91-audios" },
    nameHints: ["psalm 91", "divine shield", "warfare prayer"],
  },
  familyBlessing: {
    name: "Family & Loved Ones Blessing & Protection Prayer Pack",
    usd: 12,
    pdf: "Family-Loved-Ones-Blessing-Prayer-Pack.pdf",
    audioPage: { title: "Family Blessing Audio Companion", path: "/family-blessing-audios" },
    nameHints: ["family & loved ones", "family blessing", "blessing & protection", "loved ones blessing"],
  },
};

/** The bump a Mundpay product name refers to, if any. */
export function bumpForName(name: string): BumpKey | undefined {
  const lower = name.toLowerCase();
  return (Object.keys(ORDER_BUMPS) as BumpKey[]).find((key) => ORDER_BUMPS[key].nameHints.some((hint) => lower.includes(hint)));
}

/** The bump sold at this price, for an offer that arrives without a name. */
export function bumpForPrice(usd: number): BumpKey | undefined {
  return (Object.keys(ORDER_BUMPS) as BumpKey[]).find((key) => ORDER_BUMPS[key].usd === usd);
}
