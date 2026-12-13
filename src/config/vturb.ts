/**
 * VTurb / ConverteAI player.
 * Swap the player by editing this file only.
 *
 * The element id is the smartplayer id (vid-…).
 * VTURB_SMARTPLAYER_SRC is the web component runtime.
 * VTURB_PLAYER_SCRIPT_URL is the account A/B player script for this video.
 */
export const VTURB_PLAYER_ID = "vid-6aef8b3377c651ee44d6b98f";

/**
 * The player script looks up this element, then rewrites its id to VTURB_PLAYER_ID.
 * It is the A/B test id in VTURB_PLAYER_SCRIPT_URL (`ab-` + that id).
 */
export const VTURB_AB_ELEMENT_ID = "ab-6aef8b14a315ca797236aba7";

export const VTURB_SMARTPLAYER_SRC =
  "https://scripts.converteai.net/lib/js/smartplayer-wc/v4/smartplayer.js";

export const VTURB_PLAYER_SCRIPT_URL =
  "https://scripts.converteai.net/b9caa012-7f84-46a7-9dd1-e301e6f20818/ab-test/6aef8b14a315ca797236aba7/player.js";

/** Inline style captured from the original player element. */
export const VTURB_PLAYER_STYLE =
  "display:block;margin:0 auto;width:100%;max-width:var(--player-vertical-width,400px);--fakebar-background-color:#ffdd00;--fakebar-height:10px;--resume-background-color:#5AA738;--resume-foreground-color:#FFFFFF;--style-background:#1890FF;--style-foreground:#FFFFFF;--player-border-radius:0px;--bigplay-background:#1890FF";
