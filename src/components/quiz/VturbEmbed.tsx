import { useEffect, useRef } from "react";

import { VTURB_AB_ELEMENT_ID, VTURB_PLAYER_SCRIPT_URL, VTURB_PLAYER_STYLE } from "@/config/vturb";

/**
 * VTurb smartplayer. Ids and script URLs live in src/config/vturb.ts.
 * The player script looks up the A/B test element, fills its preload,
 * rewrites the id to the vid- id, and loads smartplayer.js itself.
 */
export function VturbEmbed() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = host.current;
    if (!parent || document.getElementById(VTURB_AB_ELEMENT_ID)) return;
    const player = document.createElement("vturb-smartplayer");
    player.id = VTURB_AB_ELEMENT_ID;
    player.setAttribute("style", VTURB_PLAYER_STYLE);
    parent.appendChild(player);
    const script = document.createElement("script");
    script.src = VTURB_PLAYER_SCRIPT_URL;
    script.async = true;
    parent.appendChild(script);
    return () => {
      script.remove();
      player.remove();
    };
  }, []);

  return <div className="mx-auto w-full max-w-[400px]" data-testid="vturb-player" ref={host} />;
}
