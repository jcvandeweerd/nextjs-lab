import s from "./header.module.css";
import { XrayToggle } from "./xray-toggle";

export function Header() {
  return (
    <header className={s.header}>
      <nav aria-label="Hoofdnavigatie" className={s.nav}>
        <a href="#simulator">Simulator</a>
        <a href="#eilanden">Werkwijze</a>
        <a href="#contact">Contact</a>
      </nav>
      <XrayToggle />
    </header>
  );
}
