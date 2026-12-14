import { createFileRoute } from "@tanstack/react-router";

import { PrivacyContent } from "@/components/white-sales/legal";
import { WhiteFrame } from "@/components/white-sales/WhiteFrame";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy" },
      {
        name: "description",
        content:
          "How this site handles checkout details and the name stored in your browser. Payments are processed securely by the checkout provider.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function PrivacyPage() {
  return (
    <WhiteFrame>
      <PrivacyContent />
    </WhiteFrame>
  );
}
