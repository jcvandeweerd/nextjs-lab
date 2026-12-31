import { site } from "@/lib/site";
import { Delta } from "./delta";
import s from "./contact.module.css";

export function Contact() {
  return (
    <footer
      id="contact"
      className={s.contact}
      data-boundary="server"
      data-file="components/contact.tsx"
    >
      <h2>Zin om samen iets te bouwen?</h2>
      <div className={s.links}>
        <a href={site.github}>Vind me op GitHub</a>
        <a href={site.repo}>Lees de code van deze site</a>
      </div>
      <Delta />
    </footer>
  );
}
