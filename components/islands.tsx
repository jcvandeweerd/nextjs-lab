import s from "./islands.module.css";

const islands = [
  {
    id: "react",
    name: "React",
    claim: "Een component wordt pas client als hij luistert, meet of beweegt.",
    detail:
      "State staat zo laag mogelijk in de boom. Zware clientcomponenten krijgen servercontent via children, zodat de grens smal blijft en de bundel klein.",
  },
  {
    id: "nextjs",
    name: "Next.js",
    claim: "De cachegrens is een ontwerpkeuze, geen optimalisatie achteraf.",
    detail:
      "Per component bepaal je wat in de schil zit, hoe lang het geldig is en wat streamt. Wie dat vroeg vastlegt, hoeft later geen pagina’s te redden met een spinner.",
  },
  {
    id: "typescript",
    name: "TypeScript",
    claim: "Een toestand die niet mag bestaan, moet niet te typen zijn.",
    detail:
      "Discriminated unions in plaats van losse booleans, satisfies om literals te bewaren, en types die je afleidt van één bron. Valideren doe je aan de rand, daarna vertrouw je het type.",
  },
  {
    id: "vercel",
    name: "Vercel",
    claim: "Je performance is wat je bezoekers meten, niet wat je laptop zegt.",
    detail:
      "Previews maken elke wijziging te beoordelen voordat hij live staat. Functions draaien dicht bij de data, de schil dicht bij de bezoeker, en veldmetingen bepalen wat je daarna aanpakt.",
  },
] as const;

export function Islands() {
  return (
    <section
      id="eilanden"
      className={s.islands}
      data-boundary="server"
      data-file="components/islands.tsx"
    >
      <h2>Vier eilanden, één manier van werken</h2>
      <div className={s.list}>
        {islands.map(({ id, name, claim, detail }) => (
          <article key={id} id={id}>
            <h3>{name}</h3>
            <div>
              <p className={s.claim}>{claim}</p>
              <p>{detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
