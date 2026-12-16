import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { faithScript, scriptName } from "@/lib/faith-script";

export const Route = createFileRoute("/my-script")({
  validateSearch: (search: Record<string, unknown>): { name?: string } => {
    const name = scriptName(search["name"]);
    return name ? { name } : {};
  },
  component: MyScript,
  head: () => ({ meta: [
    { title: "Your Personal Faith Script — My Faith Sanctuary" },
    { name: "description", content: "Your personal Script of faith declarations, written with your name, to read aloud every day." },
    { property: "og:title", content: "Your Personal Faith Script — My Faith Sanctuary" },
    { property: "og:description", content: "A personal Script of faith declarations to read aloud every day." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
});

/** The buyer's personal Script: declarations written around their first name, printable or saved as PDF. */
function MyScript() {
  const { name } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [draft, setDraft] = useState(name ?? "");
  const sections = faithScript(name ?? "");

  function personalise(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = scriptName(draft);
    void navigate({ to: ".", search: next ? { name: next } : {}, replace: true });
  }

  return (
    <div className="theme-sanctuary min-h-screen bg-background font-serif text-foreground print:bg-white print:text-black">
      <main className="mx-auto max-w-xl px-4 py-10">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary">My Faith Sanctuary</p>
        <h1 className="mt-3 text-center text-3xl font-bold text-primary">
          {name ? `${name}'s Personal Faith Script` : "Your Personal Faith Script"}
        </h1>
        <p className="mt-3 text-center text-muted-foreground print:hidden">
          Read these words aloud every morning for the next 21 days. They are taken from Scripture and written for you.
        </p>

        <form onSubmit={personalise} className="mt-6 flex flex-col gap-2 rounded-2xl border border-primary/50 bg-card p-4 print:hidden sm:flex-row sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold">
            Your first name
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={30}
              autoComplete="given-name"
              className="rounded-lg border border-input bg-background px-3 py-2 text-base font-normal text-foreground"
            />
          </label>
          <button type="submit" className="rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground">
            Write my Script
          </button>
        </form>

        <article className="mt-8 flex flex-col gap-6">
          {sections.map((s) => (
            <section key={s.heading} aria-label={s.heading}>
              <h2 className="text-xl font-bold text-primary">{s.heading}</h2>
              <ul className="mt-2 flex flex-col gap-2 text-lg leading-relaxed">
                {s.lines.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </section>
          ))}
          <p className="text-lg font-bold">In the name of Jesus. Amen.</p>
        </article>

        <button type="button" onClick={() => window.print()} className="mt-8 block w-full rounded-xl bg-primary px-5 py-4 text-center font-bold text-primary-foreground print:hidden">
          Print or save my Script as PDF
        </button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          These declarations offer biblical encouragement and make no promise of specific results.
        </p>
      </main>
    </div>
  );
}
