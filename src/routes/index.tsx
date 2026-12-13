import { createFileRoute } from "@tanstack/react-router";

import { QuizExperience } from "@/components/quiz/QuizExperience";

const TITLE = "Divine Manifestation Quiz";
const DESC = "Discover your divine path to abundance and transformation";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function Index() {
  return <QuizExperience />;
}
