import { connection } from "next/server";
import { Suspense } from "react";
import s from "./stream-stamp.module.css";

const clock = new Intl.DateTimeFormat("nl-NL", {
  timeZone: "Europe/Amsterdam",
  timeStyle: "medium",
});

/** Alles eromheen komt uit de statische schil; alleen deze regel wordt per bezoek gerenderd. */
async function Streamed() {
  await connection();
  const region = process.env.VERCEL_REGION;
  return (
    <>
      Deze regel is om {clock.format(new Date())} voor jou gestreamd
      {region ? ` uit ${region}` : ""}.
    </>
  );
}

export function StreamStamp() {
  return (
    <p className={s.stamp} data-dynamic>
      <Suspense fallback="De schil staat er al, deze regel is onderweg.">
        <Streamed />
      </Suspense>
    </p>
  );
}
