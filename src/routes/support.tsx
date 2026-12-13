import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/support")({
  component: SupportPage,
  head: () => ({
    meta: [
      { title: "Support" },
      { name: "description", content: "Contact support about an order or a download." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function SupportPage() {
  return (
    <LegalPage title="Support">
      <p>
        Questions about an order or a download link? Email{" "}
        <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
          support.fakko.solutions@gmail.com
        </a>{" "}
        and we reply within 24 hours.
      </p>
      <p>
        For a refund, Digistore24 support is at{" "}
        <a
          href="https://www.digistore24.com/support"
          className="underline"
          rel="noopener noreferrer"
        >
          https://www.digistore24.com/support
        </a>
        . Our{" "}
        <a href="/ds/refund" className="underline">
          refund policy
        </a>{" "}
        explains the 60-day money-back guarantee.
      </p>
    </LegalPage>
  );
}
