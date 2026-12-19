import { createFileRoute } from "@tanstack/react-router";
import { FAMILY_BLESSING_AUDIOS, ORDER_BUMPS } from "@/lib/order-bumps";

const TITLE = "Family Blessing Audio Companion — My Faith Sanctuary";

export const Route = createFileRoute("/family-blessing-audios")({
  component: FamilyBlessingAudios,
  head: () => ({ meta: [
    { title: TITLE },
    { name: "description", content: "Listen to or download the three guided family blessing recordings: a blessing over your children, a prayer for peace at home, and a prayer of healing and protection over loved ones." },
    { property: "og:title", content: TITLE },
    { property: "og:description", content: "Three guided family blessing recordings in MP3, with the complete prayer guide." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
});

/** Buyer page for the Family Blessing pack: play or download each recording and open the guide. No login. */
function FamilyBlessingAudios() {
  const guide = `/media/ebooks/${ORDER_BUMPS.familyBlessing.pdf}`;
  return (
    <div className="theme-sanctuary min-h-screen bg-background font-serif text-foreground">
      <main className="mx-auto max-w-xl px-4 py-10">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary">My Faith Sanctuary</p>
        <h1 className="mt-3 text-center text-3xl font-bold text-primary">Your Family Blessing Audio Companion</h1>
        <p className="mt-3 text-center text-muted-foreground">
          Three guided recordings to pray over the people you love. Find a quiet place and press play, or download them to your phone for the night.
        </p>
        <ol className="mt-8 flex flex-col gap-4">
          {FAMILY_BLESSING_AUDIOS.map((a, i) => {
            const src = `/media/audio/${a.file}`;
            return (
              <li key={a.file} className="rounded-2xl border border-primary/50 bg-card p-4">
                <h2 className="text-lg font-bold">
                  <span className="text-primary">{i + 1}.</span> {a.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{a.about}</p>
                <audio controls preload="none" src={src} className="mt-3 w-full" aria-label={a.title} />
                <a href={src} download className="mt-3 inline-block text-sm font-semibold text-primary underline">
                  Download MP3
                </a>
              </li>
            );
          })}
        </ol>
        <section className="mt-6 rounded-2xl border border-primary/50 bg-card p-4 text-center">
          <h2 className="text-lg font-bold">Your prayer guide</h2>
          <p className="mt-1 text-sm text-muted-foreground">Twenty-two prayers for your children, your home and your loved ones, with a 7-day household blessing covenant.</p>
          <a href={guide} download className="mt-3 inline-block rounded-lg bg-primary px-5 py-3 font-bold text-primary-foreground">
            Download the guide (PDF)
          </a>
        </section>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Need help? Visit our <a href="/support" className="underline">support page</a>.{" "}
          <a href="/faith-app?paid=true&delivery=1" className="font-semibold text-primary underline">Open the Members App</a>
        </p>
      </main>
    </div>
  );
}
