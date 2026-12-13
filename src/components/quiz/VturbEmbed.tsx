import { useEffect, useRef } from "react";

import {
  VTURB_AB_ELEMENT_ID,
  VTURB_PLACEHOLDER_PADDING,
  VTURB_PLAYER_SCRIPT_URL,
  VTURB_PLAYER_STYLE,
  VTURB_SCRIPT_DELAY_MS,
} from "@/config/vturb";

/**
 * Same mount the competitor uses: a 9:16 placeholder inside the A/B smartplayer,
 * then player.js on the next tick. That script picks the variant and its pitchTime.
 */
export function VturbEmbed() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = host.current;
    if (!parent || document.getElementById(VTURB_AB_ELEMENT_ID)) return;
    parent.innerHTML =
      `<vturb-smartplayer id="${VTURB_AB_ELEMENT_ID}" style="${VTURB_PLAYER_STYLE}">` +
      `<div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: ${VTURB_PLACEHOLDER_PADDING} 0 0; z-index: 0; background-color: black;"></div>` +
      `</vturb-smartplayer>`;
    let script: HTMLScriptElement | null = null;
    const timer = window.setTimeout(() => {
      script = document.createElement("script");
      script.src = VTURB_PLAYER_SCRIPT_URL;
      script.async = true;
      document.head.appendChild(script);
    }, VTURB_SCRIPT_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      script?.remove();
      parent.innerHTML = "";
    };
  }, []);

  return (
    <div
      className="mx-auto w-full max-w-[400px]"
      style={{ aspectRatio: "9 / 16" }}
      data-testid="vturb-player"
      ref={host}
    />
  );
}
