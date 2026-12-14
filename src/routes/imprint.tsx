import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/imprint")({
  component: ImprintPage,
  head: () => ({
    meta: [
      { title: "Imprint" },
      {
        name: "description",
        content:
          "Seller information for Kayque Melo, sole trader, in Foros de Salvaterra, Portugal.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function ImprintPage() {
  return (
    <LegalPage title="Imprint" refundHref="/refund" kitsHref="/ds">
      <address className="not-italic">
        Kayque Melo (sole trader)
        <br />
        Rua Dr. Francisco Sá Carneiro 75
        <br />
        2120-230 Foros de Salvaterra
        <br />
        Portugal
      </address>
      <p>
        Phone:{" "}
        <a href="tel:+351966979710" className="underline">
          +351 966 979 710
        </a>
      </p>
      <p>
        Email:{" "}
        <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
          support.fakko.solutions@gmail.com
        </a>
      </p>
      <p>
        Payments are processed securely by the checkout provider. Digital products. Nothing is
        shipped.
      </p>
    </LegalPage>
  );
}
