import { createFileRoute } from "@tanstack/react-router";
import { DEVOTIONAL_AUDIOS } from "@/lib/offer-kits";

export const Route = createFileRoute("/prayer-audios")({
  component: PrayerAudios,
  head: () => ({ meta: [
    { title: "7 Daily Devotional Prayer Audios — My Faith Sanctuary" },
    { name: "description", content: "Listen to or download your seven guided devotional prayers, one for each day of the week." },
    { property: "og:title", content: "7 Daily Devotional Prayer Audios — My Faith Sanctuary" },
    { property: "og:description", content: "Seven guided devotional prayers in MP3, one for each day of the week." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
});

/** Buyer page for the seven devotional prayer audios: play on the page or download each MP3. No login. */
function PrayerAudios() {
  return (
    <div className="theme-sanctuary min-h-screen bg-background font-serif text-foreground">
      <main className="mx-auto max-w-xl px-4 py-10">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary">My Faith Sanctuary</p>
        <h1 className="mt-3 text-center text-3xl font-bold text-primary">Your 7 Daily Devotional Prayers</h1>
        <p className="mt-3 text-center text-muted-foreground">
          One guided prayer for each day of the week. Find a quiet place, press play and pray along. Each one takes about two minutes.
        </p>
        <ol className="mt-8 flex flex-col gap-4">
          {DEVOTIONAL_AUDIOS.map((a) => {
            const src = `/media/audio/${a.file}`;
            return (
              <li key={a.file} className="rounded-2xl border border-primary/50 bg-card p-4">
                <h2 className="text-lg font-bold">
                  <span className="text-primary">Day {a.day}</span> · {a.title}
                </h2>
                <audio controls preload="none" src={src} className="mt-3 w-full" aria-label={`Day ${a.day}: ${a.title}`} />
                <a href={src} download className="mt-3 inline-block text-sm font-semibold text-primary underline">
                  Download MP3 (Day {a.day})
                </a>
              </li>
            );
          })}
        </ol>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Need help? Visit our <a href="/support" className="underline">support page</a>.{" "}
          <a href="/faith-app?paid=true&delivery=1" className="font-semibold text-primary underline">Open the Members App</a>
        </p>
      </main>
    </div>
  );
}
