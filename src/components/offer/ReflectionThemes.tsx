import future from "@/assets/theme_future.jpg.asset.json";
import faith from "@/assets/theme_faith.jpg.asset.json";
import home from "@/assets/theme_home.jpg.asset.json";
import car from "@/assets/theme_car.jpg.asset.json";
import family from "@/assets/theme_family.jpg.asset.json";
import health from "@/assets/theme_health.jpg.asset.json";
import abundance from "@/assets/theme_abundance.jpg.asset.json";
import boost from "@/assets/theme_boost.jpg.asset.json";
import blocks from "@/assets/theme_blocks.jpg.asset.json";
import mult from "@/assets/theme_mult.jpg.asset.json";

interface ReflectionTheme { name: string; img: string }

const THEMES: readonly ReflectionTheme[] = [
  { name: "My Future", img: future.url },
  { name: "Faith Decision", img: faith.url },
  { name: "Dream Home", img: home.url },
  { name: "Daily Faith", img: car.url },
  { name: "Happy Family", img: family.url },
  { name: "Inner Peace", img: health.url },
  { name: "Abundance", img: abundance.url },
  { name: "Renewed Hope", img: boost.url },
  { name: "Letting Go", img: blocks.url },
  { name: "Gratitude", img: mult.url },
];

/** The reflection themes, shown as a two-column grid of gold-framed tiles with a picture each. */
export function ReflectionThemes() {
  return (
    <section aria-labelledby="themes-heading" className="mt-10">
      <h2 id="themes-heading" className="text-3xl font-bold text-primary">Your themes for reflection:</h2>
      <ul className="mx-auto mt-5 grid max-w-2xl grid-cols-2 gap-3">
        {THEMES.map((theme) => (
          <li key={theme.name} className="flex min-h-[78px] min-w-0 items-center justify-center gap-3 rounded-xl border-[3px] border-primary bg-card p-3 text-lg font-bold">
            <img src={theme.img} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0 rounded-lg border-2 border-primary object-cover" />
            <span className="min-w-0">{theme.name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
