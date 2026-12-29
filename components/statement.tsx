import s from "./statement.module.css";

export function Statement() {
  return (
    <section className={s.statement} data-boundary="server" data-file="components/statement.tsx">
      <p className={s.lead}>
        Een weerd is land tussen het water. Zo bouw ik ook frontends: vaste grond die er meteen
        staat, met data die eromheen stroomt.
      </p>
      <div className={s.body}>
        <p>
          Ik ben senior frontend developer en werk met React, Next.js, TypeScript en Vercel. Het
          liefst zit ik op de architectuur: waar de grens tussen server en client loopt, wat je
          cachet, en wat een keuze over een jaar kost.
        </p>
        <p>
          Deze site is daar zelf een voorbeeld van. Zet <strong>Röntgen</strong> aan en je ziet per
          onderdeel waar het rendert en in welk bestand het staat.
        </p>
      </div>
    </section>
  );
}
