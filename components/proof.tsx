import { cacheLife } from "next/cache";
import s from "./proof.module.css";
import { Vitals } from "./vitals";

const stamp = new Intl.DateTimeFormat("nl-NL", {
  timeZone: "Europe/Amsterdam",
  dateStyle: "long",
  timeStyle: "short",
});

async function renderedAt() {
  "use cache";
  cacheLife("max");
  return stamp.format(new Date());
}

export async function Proof() {
  return (
    <section className={s.proof} data-boundary="server" data-file="components/proof.tsx">
      <h2>Jouw bezoek, nu gemeten</h2>
      <Vitals />
      <p className={s.note}>
        Je browser meet dit zelf en er wordt niets verstuurd. De schil van deze pagina is gerenderd
        op {await renderedAt()} en komt sindsdien uit de cache.
      </p>
    </section>
  );
}
