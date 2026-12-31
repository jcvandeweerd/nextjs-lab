"use client";

import { useEffect, useState } from "react";
import s from "./xray-toggle.module.css";

/**
 * De sectiegrenzen staan als data-attributen in de server-HTML. Deze knop zet
 * alleen een vlag op <html>; CSS doet de rest, dus er rendert niets opnieuw.
 */
export function XrayToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-xray", on);
    return () => document.documentElement.removeAttribute("data-xray");
  }, [on]);

  return (
    <button type="button" className={s.toggle} aria-pressed={on} onClick={() => setOn(!on)}>
      <span className={s.dot} aria-hidden />
      Röntgen
    </button>
  );
}
