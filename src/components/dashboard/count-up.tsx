"use client";

import { useEffect, useState } from "react";

const format = new Intl.NumberFormat("sv-SE");

/** A number that counts up from zero when it appears or changes. */
export function CountUp({ value, duration = 1100, suffix = "" }: { value: number; duration?: number; suffix?: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(value * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return (
    <span aria-label={`${format.format(value)}${suffix}`}>
      <span aria-hidden>
        {format.format(shown)}
        {suffix}
      </span>
    </span>
  );
}

/** Green pill for growth, red for decline, like "▲ 8,3 %". */
export function ChangePill({ change }: { change: number | null }) {
  if (change === null) return null;
  const up = change >= 0;
  return (
    <span
      className={
        up
          ? "inline-flex items-center gap-1 rounded-lg bg-signal-green px-2 py-0.5 text-xs font-semibold text-black"
          : "inline-flex items-center gap-1 rounded-lg bg-signal-red px-2 py-0.5 text-xs font-semibold text-black"
      }
    >
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      {Math.abs(change).toLocaleString("sv-SE")} %
    </span>
  );
}
