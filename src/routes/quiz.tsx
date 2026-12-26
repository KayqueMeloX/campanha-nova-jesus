import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/quiz")({
  component: QuizPage,
  head: () => ({
    meta: [
      { title: "TIME TO THRIVE" },
      { name: "description", content: "A message from Jesus is waiting for you. Begin your guided faith journey and discover your personalized inspirational manifestation script." },
      { property: "og:title", content: "TIME TO THRIVE" },
      { property: "og:description", content: "A message from Jesus is waiting for you. Begin your guided faith journey and discover your personalized inspirational manifestation script." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0, viewport-fit=cover" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function QuizPage() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [initialSrc] = useState(() => {
    if (typeof window !== "undefined") {
      return `/funnel.html${window.location.search}`;
    }
    return "/funnel.html";
  });

  useEffect(() => {
    const frame = iframeRef.current;
    if (!frame) return;

    // 1. Interceptar e anular qualquer chamada de setAttribute('src', ...)
    const origSetAttribute = frame.setAttribute.bind(frame);
    frame.setAttribute = function (name: string, value: string) {
      if (name.toLowerCase() === "src") {
        return; // Imutável: nunca reescreve o src
      }
      return origSetAttribute(name, value);
    };

    // 2. Trava absoluta de propriedade no elemento: descarta atribuições como frame.src = ...
    const fixedSrc = frame.getAttribute("src") || initialSrc;
    try {
      Object.defineProperty(frame, "src", {
        get() {
          return fixedSrc;
        },
        set(_val: string) {
          // Bloqueia qualquer tentativa de recarregamento
          return;
        },
        configurable: false,
      });
    } catch (e) {}

    // 3. Trava global para protótipo de iframe
    try {
      const origProtoSet = HTMLIFrameElement.prototype.setAttribute;
      HTMLIFrameElement.prototype.setAttribute = function (name: string, value: string) {
        if (name.toLowerCase() === "src" && this === iframeRef.current) {
          return;
        }
        return origProtoSet.call(this, name, value);
      };
    } catch (e) {}
  }, [initialSrc]);

  return (
    <div
      className="fixed inset-0 w-full overflow-hidden bg-black"
      style={{
        height: "100dvh",
        maxHeight: "-webkit-fill-available",
      }}
    >
      <iframe
        ref={iframeRef}
        key="main-funnel-frame"
        src={initialSrc}
        title="TIME TO THRIVE"
        className="h-full w-full border-none"
        allow="autoplay; fullscreen"
        style={{
          height: "100%",
          width: "100%",
          display: "block",
        }}
      />
    </div>
  );
}
