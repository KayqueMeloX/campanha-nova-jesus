import future from "@/assets/funnel/theme_future.jpg";
import faith from "@/assets/funnel/theme_faith.jpg";
import home from "@/assets/funnel/theme_home.jpg";
import car from "@/assets/funnel/theme_car.jpg";
import family from "@/assets/funnel/theme_family.jpg";
import health from "@/assets/funnel/theme_health.jpg";
import abundance from "@/assets/funnel/theme_abundance.jpg";
import boost from "@/assets/funnel/theme_boost.jpg";
import blocks from "@/assets/funnel/theme_blocks.jpg";
import mult from "@/assets/funnel/theme_mult.jpg";

interface ReflectionTheme { name: string; img: string }

const THEMES: readonly ReflectionTheme[] = [
  { name: "My Future", img: future },
  { name: "Faith Decision", img: faith },
  { name: "Dream Home", img: home },
  { name: "Daily Faith", img: car },
  { name: "Happy Family", img: family },
  { name: "Inner Peace", img: health },
  { name: "Abundance", img: abundance },
  { name: "Renewed Hope", img: boost },
  { name: "Letting Go", img: blocks },
  { name: "Gratitude", img: mult },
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
