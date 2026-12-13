import { useEffect, useRef } from "react";

export {
  DS24_NO,
  DS24_SALES_BADGE,
  DS24_THANKYOU_BADGE,
  DS24_UPSELL_JS,
  DS24_YES,
} from "@/config/checkouts";

import { DS24_UPSELL_JS } from "@/config/checkouts";

export interface DigistoreScriptProps {
  src: string;
  onLoad?: () => void;
}

/**
 * Loads a Digistore24 script inside its own container. The element is created in the
 * browser (a <script> rendered by React would not execute) and removed on unmount.
 */
export function DigistoreScript({ src, onLoad }: DigistoreScriptProps) {
  const container = useRef<HTMLDivElement>(null);
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = src;
    script.addEventListener("load", () => onLoadRef.current?.());
    host.appendChild(script);
    return () => {
      script.remove();
    };
  }, [src]);

  return <div ref={container} />;
}

type DigistoreWindow = Window & { digistoreUpsell?: () => void };

/** Loads digistore.js, then runs digistoreUpsell(). Render it after the Yes/No links. */
export function DigistoreUpsell() {
  return (
    <DigistoreScript
      src={DS24_UPSELL_JS}
      onLoad={() => {
        try {
          (window as DigistoreWindow).digistoreUpsell?.();
        } catch {
          // The Yes/No links still work as plain links if Digistore24's script fails.
        }
      }}
    />
  );
}
