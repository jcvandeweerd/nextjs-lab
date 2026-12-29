import type { CSSProperties } from "react";
import { type Island, fields, variants } from "@/lib/field";
import { site } from "@/lib/site";
import s from "./hero.module.css";
import { River } from "./river";
import { StreamStamp } from "./stream-stamp";

const place = (i: Island, width: number, height: number): CSSProperties => ({
  left: `${(i.x / width) * 100}%`,
  top: `${(i.y / height) * 100}%`,
  width: `${((i.r * 2) / width) * 100}%`,
});

export function Hero() {
  return (
    <section className={s.hero} data-boundary="server" data-file="components/hero.tsx">
      <div className={s.stage}>
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/stroom/staand" />
          <img className={s.box} src="/stroom/liggend" alt="" />
        </picture>
        <River className={s.box} />

        <h1 className={s.title}>
          <span>Christian</span> <span>van de</span> <span>Weerd</span>
          <small>{site.role}</small>
        </h1>

        {variants.map((variant) => {
          const { width, height, islands } = fields[variant];
          return (
            <nav key={variant} className={s.box} data-variant={variant} aria-label="Expertise">
              {islands.map((i) =>
                "href" in i ? (
                  <a
                    key={i.href}
                    href={i.href}
                    className={s.island}
                    style={place(i, width, height)}
                  >
                    {i.label}
                  </a>
                ) : null,
              )}
            </nav>
          );
        })}

        <StreamStamp />
      </div>
    </section>
  );
}
