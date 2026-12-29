"use client";

import { useEffect, useRef } from "react";
import { startRiver } from "@/lib/river";
import s from "./river.module.css";

export function River({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const section = canvas?.closest("section");
    if (!canvas || !section) return;

    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = calm.matches ? undefined : startRiver(canvas, section);
    };
    sync();
    calm.addEventListener("change", sync);
    return () => {
      calm.removeEventListener("change", sync);
      stop?.();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`${s.canvas} ${className ?? ""}`} />;
}
