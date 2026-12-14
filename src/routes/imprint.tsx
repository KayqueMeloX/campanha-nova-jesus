import { createFileRoute } from "@tanstack/react-router";

import { ImprintContent } from "@/components/white-sales/legal";
import { WhiteFrame } from "@/components/white-sales/WhiteFrame";

export const Route = createFileRoute("/imprint")({
  component: ImprintPage,
  head: () => ({
    meta: [
      { title: "Imprint" },
      {
        name: "description",
        content:
          "Kayque Melo (sole trader), Rua Dr. Francisco Sá Carneiro 75, 2120-230 Foros de Salvaterra, Portugal.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function ImprintPage() {
  return (
    <WhiteFrame>
      <ImprintContent />
    </WhiteFrame>
  );
}
