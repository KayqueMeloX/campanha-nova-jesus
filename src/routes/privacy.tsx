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
    <LegalPage title="Privacy">
      <p>
        The quiz stores the name you type and the simulated balance in your browser&apos;s session
        storage so the offer page can greet you. That information stays on your device for the
        browser session and is not sent to a server by this site.
      </p>
      <p>
        Campaign parameters in the page address (such as utm_source) are kept in session storage and
        added to the Digistore24 checkout link so the order can be attributed. Checkout itself is
        handled by Digistore24, which collects the details you enter on their order form under their
        own privacy policy.
      </p>
      <p>This site does not run advertising pixels until an id is added in the pixel config.</p>
    </LegalPage>
  );
}
