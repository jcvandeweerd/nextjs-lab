/**
 * Vereenvoudigd tijdmodel voor een pagina met een trage databron.
 * Aannames (ms): warme verbinding, CDN dicht bij de bezoeker, function naast de data.
 */
const PAINT = 50;
const FUNCTION = 40;
const HYDRATE = 180;

export type Input = { rtt: number; db: number; personal: boolean };
export type StrategyId = "cache" | "ppr" | "blocking" | "client";

export type Timing =
  | { status: "ok"; shell: number; content: number }
  | { status: "unfit"; reason: string };

export type Strategy = {
  id: StrategyId;
  name: string;
  api: string;
  cost: string;
  time: (input: Input) => Timing;
};

export const strategies: readonly Strategy[] = [
  {
    id: "cache",
    name: "Gecacht",
    api: "'use cache' + cacheLife()",
    cost: "De data is zo vers als je laatste revalidatie.",
    time: ({ rtt, personal }) =>
      personal
        ? { status: "unfit", reason: "Een gedeelde cache past niet bij data per gebruiker." }
        : { status: "ok", shell: rtt + PAINT, content: rtt + PAINT },
  },
  {
    id: "ppr",
    name: "Schil + stream",
    api: "<Suspense> om de trage component",
    cost: "Je ontwerpt een fallback die niet verspringt.",
    time: ({ rtt, db }) => ({
      status: "ok",
      shell: rtt + PAINT,
      content: rtt + FUNCTION + db + PAINT,
    }),
  },
  {
    id: "blocking",
    name: "Blokkerende SSR",
    api: "await in de page, geen Suspense",
    cost: "Je traagste query bepaalt het eerste beeld.",
    time: ({ rtt, db }) => {
      const done = rtt + FUNCTION + db + PAINT;
      return { status: "ok", shell: done, content: done };
    },
  },
  {
    id: "client",
    name: "Fetch in de browser",
    api: "useEffect of een querylibrary",
    cost: "Eerst JavaScript laden, dan pas de data vragen.",
    time: ({ rtt, db }) => ({
      status: "ok",
      shell: rtt + PAINT,
      content: rtt + PAINT + rtt + HYDRATE + rtt + FUNCTION + db,
    }),
  },
];

/** Onder deze grens merkt een bezoeker nauwelijks dat er gewacht wordt. */
const NOTICEABLE = 400;

export function advise({ rtt, db, personal }: Input): { pick: StrategyId; why: string } {
  if (!personal)
    return {
      pick: "cache",
      why: "Iedereen ziet dezelfde data, dus render één keer en ververs op de achtergrond.",
    };
  if (rtt + FUNCTION + db + PAINT <= NOTICEABLE)
    return {
      pick: "blocking",
      why: "De bron is snel genoeg. Een fallback zou alleen maar flitsen.",
    };
  return {
    pick: "ppr",
    why: "De schil staat er direct en de trage data stroomt erachteraan in dezelfde response.",
  };
}
