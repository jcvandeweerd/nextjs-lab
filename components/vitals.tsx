"use client";

import { useReportWebVitals } from "next/web-vitals";
import { useState } from "react";
import s from "./vitals.module.css";

const metrics = {
  TTFB: { label: "Eerste byte", good: 800, pending: "nog niet gemeten" },
  FCP: { label: "Eerste beeld", good: 1800, pending: "nog niet gemeten" },
  LCP: { label: "Grootste element", good: 2500, pending: "na je eerste klik" },
  INP: { label: "Reactie op invoer", good: 200, pending: "als je dit tabblad verlaat" },
  CLS: { label: "Verspringing", good: 0.1, pending: "als je dit tabblad verlaat" },
} as const;

type Name = keyof typeof metrics;
const names = Object.keys(metrics) as Name[];
const isName = (name: string): name is Name => name in metrics;

type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

const format = (name: Name, value: number) =>
  name === "CLS"
    ? value.toLocaleString("nl-NL", { maximumFractionDigits: 3 })
    : `${Math.round(value).toLocaleString("nl-NL")} ms`;

export function Vitals() {
  const [values, setValues] = useState<Partial<Record<Name, number>>>({});

  // Stabiele referentie: de hook abonneert zich opnieuw als de callback verandert.
  const [report] = useState(() => ({ name, value }: Metric) => {
    if (isName(name)) setValues((prev) => ({ ...prev, [name]: value }));
  });
  useReportWebVitals(report);

  return (
    <dl className={s.vitals} data-boundary="client" data-file="components/vitals.tsx">
      {names.map((name) => {
        const { label, good, pending } = metrics[name];
        const value = values[name];
        return (
          <div key={name}>
            <dt>
              {label} <abbr>{name}</abbr>
            </dt>
            <dd data-pending={value === undefined || undefined}>
              {value === undefined ? pending : format(name, value)}
            </dd>
            <dd className={s.goal}>
              {value === undefined
                ? `goed tot ${format(name, good)}`
                : value <= good
                  ? `goed, de grens is ${format(name, good)}`
                  : `boven de grens van ${format(name, good)}`}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
