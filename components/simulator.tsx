"use client";

import { type CSSProperties, useId, useState } from "react";
import { type Input, advise, strategies } from "@/lib/strategies";
import s from "./simulator.module.css";

const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;

export function Simulator() {
  const [input, setInput] = useState<Input>({ rtt: 60, db: 700, personal: true });
  const [run, setRun] = useState(0);
  const patch = (next: Partial<Input>) => setInput((prev) => ({ ...prev, ...next }));

  const rows = strategies.map((strategy) => ({ ...strategy, timing: strategy.time(input) }));
  const longest = Math.max(
    ...rows.map(({ timing }) => (timing.status === "ok" ? timing.content : 0)),
  );
  const { pick, why } = advise(input);
  const picked = strategies.find(({ id }) => id === pick);

  return (
    <section
      id="simulator"
      className={s.simulator}
      data-boundary="client"
      data-file="components/simulator.tsx"
    >
      <h2>Hoe je rendert, hangt af van je data</h2>

      <div className={s.controls}>
        <Slider
          label="Databron antwoordt in"
          min={20}
          max={2000}
          step={20}
          value={input.db}
          onChange={(db) => patch({ db })}
        />
        <Slider
          label="Netwerk van de bezoeker"
          min={10}
          max={400}
          step={10}
          value={input.rtt}
          onChange={(rtt) => patch({ rtt })}
        />
        <label className={s.switch}>
          <input
            type="checkbox"
            role="switch"
            checked={input.personal}
            onChange={(event) => patch({ personal: event.target.checked })}
          />
          Data verschilt per gebruiker
        </label>
      </div>

      <p className={s.advice} aria-live="polite">
        <strong>{picked?.name}.</strong> {why}
      </p>

      <button type="button" className={s.play} onClick={() => setRun(run + 1)}>
        Speel af in echte tijd
      </button>

      <ul
        key={run}
        className={s.rows}
        data-racing={run > 0 || undefined}
        style={{ "--race": `${longest}ms` } as CSSProperties}
      >
        {rows.map(({ id, name, api, cost, timing }) => (
          <li
            key={id}
            data-pick={id === pick || undefined}
            data-unfit={timing.status === "unfit" || undefined}
          >
            <div className={s.name}>
              <h3>{name}</h3>
              <code>{api}</code>
            </div>
            {timing.status === "ok" ? (
              <div
                className={s.track}
                style={
                  {
                    "--shell": pct(timing.shell, longest),
                    "--content": pct(timing.content, longest),
                  } as CSSProperties
                }
              >
                <span className={s.bars}>
                  <span className={s.wait} />
                  <span className={s.shell} />
                </span>
                <span className={s.numbers}>
                  {timing.shell === timing.content
                    ? `alles na ${timing.content} ms`
                    : `schil na ${timing.shell} ms, data na ${timing.content} ms`}
                </span>
              </div>
            ) : (
              <p className={s.reason}>{timing.reason}</p>
            )}
            <p className={s.cost}>{cost}</p>
          </li>
        ))}
      </ul>

      <p className={s.note}>
        Een gearceerde balk is een leeg scherm, een volle balk is een schil die op data wacht. Dit
        is een rekenmodel met een warme verbinding en een function naast de database, geen meting.
      </p>
    </section>
  );
}

type SliderProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
};

function Slider({ label, value, onChange, ...range }: SliderProps) {
  const id = useId();
  return (
    <div className={s.slider}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{value} ms</output>
      <input
        id={id}
        type="range"
        value={value}
        aria-valuetext={`${value} milliseconden`}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        {...range}
      />
    </div>
  );
}
