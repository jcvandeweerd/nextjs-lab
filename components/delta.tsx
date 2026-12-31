"use client";

import { useEffect, useRef } from "react";
import { startDelta } from "@/lib/delta";
import s from "./delta.module.css";

const WORD = "Weerd";

export function Delta() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const word = wordRef.current;
    if (!canvas || !word || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let stop: (() => void) | undefined;
    let cancelled = false;
    // De letters worden uitgelezen als obstakels, dus het echte font moet er zijn.
    void document.fonts.ready.then(() => {
      if (!cancelled) stop = startDelta(canvas, WORD, getComputedStyle(word).fontFamily);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <div className={s.delta} aria-hidden>
      <span ref={wordRef} className={s.word}>
        {WORD}
      </span>
      <canvas ref={canvasRef} />
    </div>
  );
}
