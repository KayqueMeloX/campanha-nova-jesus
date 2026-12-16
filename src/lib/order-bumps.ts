/**
 * Order bumps: extras ticked on the main checkout. Single source for the name, file and
 * audios of each bump, so the email, the audio page and the tests never disagree.
 */
export type BumpKey = "psalm91";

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

export const ORDER_BUMPS: Record<BumpKey, OrderBump> = {
  psalm91: {
    name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
    usd: 17,
    pdf: "Psalm-91-Divine-Shield-Prayer-Pack.pdf",
    audioPage: { title: "Psalm 91 Audio Companion", path: "/psalm-91-audios" },
    nameHints: ["psalm 91", "divine shield", "warfare prayer"],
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
