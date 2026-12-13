import { useEffect, useRef, useState } from "react";

const EARNINGS =
  "These earnings are not representative for the average participants. The average participant will earn significantly less or no money at all through this product or service.";

/**
 * Loads the official badge script (50322 or 50323), then moves its bar and
 * disclaimer into this footer so they are not fixed over the page.
 * The disclaimer wording and Digistore24 links stay the ones the script injects.
 */
export function DsQuietFooter({
  src,
  note,
  tone = "dark",
}: {
  src: string;
  note?: string;
  tone?: "dark" | "light";
}) {
  const badgeSlot = useRef<HTMLDivElement>(null);
  const disclaimerSlot = useRef<HTMLDivElement>(null);
  const [officialDisclaimer, setOfficialDisclaimer] = useState(false);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    document.body.appendChild(script);

    const place = () => {
      const badge = badgeSlot.current;
      const disclaimer = disclaimerSlot.current;
      const top = document.querySelector<HTMLElement>(".ds24b-top");
      const bottom = document.querySelector<HTMLElement>(".ds24b-bottom");
      if (top && badge && !badge.contains(top)) badge.appendChild(top);
      if (bottom && disclaimer && !disclaimer.contains(bottom)) {
        disclaimer.appendChild(bottom);
        setOfficialDisclaimer(true);
      }
    };
    const observer = new MutationObserver(place);
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = window.setInterval(place, 300);
    place();
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      script.remove();
    };
  }, [src]);

  return (
    <footer
      className={`ds-quiet-footer border-t px-4 py-6 text-center text-xs ${
        tone === "light"
          ? "border-border text-muted-foreground"
          : "border-white/10 text-neutral-400"
      }`}
    >
      <div ref={badgeSlot} className="ds-quiet-badge mb-3 flex justify-center" />
      {note ? <p className="mx-auto max-w-2xl">{note}</p> : null}
      <div ref={disclaimerSlot} className="ds-quiet-disclaimer mx-auto mt-3 max-w-3xl" />
      {officialDisclaimer ? null : (
        <div className="mx-auto mt-3 max-w-3xl space-y-2">
          <p>{EARNINGS}</p>
          <p>
            2026 © Digistore24 Inc. (United States) Inc. and/or its licensors. Review legal notice{" "}
            <a
              href="https://www.digistore24.com/info/imprint/2?lang=en"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              here
            </a>
            , terms of use{" "}
            <a
              href="https://www.digistore24.com/info/terms/2?lang=en"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              here
            </a>{" "}
            and privacy policy{" "}
            <a
              href="https://www.digistore24.com/info/privacy/2?lang=en"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              here
            </a>
            . Contact us{" "}
            <a
              href="https://www.digistore24.com/info/contact/2?lang=en"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              here
            </a>
            .
          </p>
        </div>
      )}
      <nav className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1" aria-label="Legal">
        <a href="/terms" className="underline">
          Terms
        </a>
        <a href="/privacy" className="underline">
          Privacy
        </a>
        <a href="/imprint" className="underline">
          Imprint
        </a>
        <a href="/ds/refund" className="underline">
          Refund
        </a>
        <a href="/support" className="underline">
          Contact
        </a>
      </nav>
    </footer>
  );
}
