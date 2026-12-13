import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/imprint")({
  component: ImprintPage,
  head: () => ({
    meta: [
      { title: "Imprint" },
      { name: "description", content: "Seller and reseller information." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function ImprintPage() {
  return (
    <LegalPage title="Imprint">
      <p>
        Digital products on this site are sold through our online reseller Digistore24 Inc., the
        merchant of record for purchases. The charge on your statement will appear as Digistore24.
      </p>
      <p>
        Support:{" "}
        <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
          support.fakko.solutions@gmail.com
        </a>
      </p>
    </LegalPage>
  );
}
