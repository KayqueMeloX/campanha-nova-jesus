/**
 * VTurb / ConverteAI player for /offer.
 * This matches the competitor embed in their offer component:
 * element id `ab-6aef8b14a315ca797236aba7`, placeholder padding 177.78% (9:16),
 * and the account A/B script loaded on the next tick.
 *
 * The script is a 50/50 test. It rewrites the element id to one of the two
 * players below and applies that player's pitchTime, which is the in-player
 * CTA reveal delay. The page does not add a second delay.
 *
 * Old config pinned only `vid-6aef8b3377c651ee44d6b98f` ("Cópia de vsç.mp4").
 */
export const VTURB_ACCOUNT_ID = "b9caa012-7f84-46a7-9dd1-e301e6f20818";

export const VTURB_AB_TEST_ID = "6aef8b14a315ca797236aba7";

/** Mount node the competitor creates. The player script replaces this id. */
export const VTURB_AB_ELEMENT_ID = "ab-6aef8b14a315ca797236aba7";

export const VTURB_SMARTPLAYER_SRC =
  "https://scripts.converteai.net/lib/js/smartplayer-wc/v4/smartplayer.js";

export const VTURB_PLAYER_SCRIPT_URL =
  "https://scripts.converteai.net/b9caa012-7f84-46a7-9dd1-e301e6f20818/ab-test/6aef8b14a315ca797236aba7/player.js";

/** Competitor sets this on the custom element. No extra player CSS variables. */
export const VTURB_PLAYER_STYLE = "display: block; margin: 0 auto; width: 100%;";

/** Same 0ms timeout the competitor uses before inserting player.js. */
export const VTURB_SCRIPT_DELAY_MS = 0;

export const VTURB_PLACEHOLDER_PADDING = "177.77777777777777%";

export interface VturbVariant {
  readonly playerId: string;
  readonly name: string;
  readonly weight: number;
  /** In-player CTA reveal delay (VTurb pitchTime), in seconds. */
  readonly ctaRevealSeconds: number;
}

export const VTURB_VARIANTS: readonly VturbVariant[] = [
  {
    playerId: "vid-6aef8b3377c651ee44d6b98f",
    name: "Cópia de vsç.mp4",
    weight: 50,
    ctaRevealSeconds: 120,
  },
  {
    playerId: "vid-6aef550a34d291d11c9bf0e5",
    name: "VSL - TIME TO THRIVE.mp4",
    weight: 50,
    ctaRevealSeconds: 300,
  },
];
