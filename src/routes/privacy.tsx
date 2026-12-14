import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy" },
      {
        name: "description",
        content: "How this site handles the name you enter and checkout data.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function PrivacyPage() {
  return (
    <LegalPage title="Privacy" refundHref="/refund" kitsHref="/ds">
      <p>
        The quiz stores the name you type and the simulated balance in your browser&apos;s session
        storage so the offer page can greet you. That information stays on your device for the
        browser session and is not sent to a server by this site.
      </p>
      <p>
        Campaign parameters in the page address (such as utm_source and fbclid) may be added to the
        checkout link so the order can be attributed. Payments are processed securely by the
        checkout provider, which collects the details you enter on the order form under its own
        privacy policy. This site does not store card numbers.
      </p>
      <p>This site does not run advertising pixels until an id is added in the pixel config.</p>
      <p>
        To ask about the information we hold, email{" "}
        <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
          support.fakko.solutions@gmail.com
        </a>
        .
      </p>
    </LegalPage>
  );
}
