"use client";

import { useEffect, useState } from "react";
import type { LeadPoint } from "@/lib/domain/dashboard";
import { outcomeLabel, outcomeOrder } from "@/lib/labels";
import type { LeadOutcome } from "@/lib/types";
import { ChevronDownIcon, LightbulbIcon } from "../icons";
import { cx } from "../ui";
import { CountUp } from "./count-up";
import { outcomeColor } from "./outcome-colors";

const ranges = [
  { days: 7, label: "Senaste 7 dagarna" },
  { days: 30, label: "Senaste 30 dagarna" },
  { days: 90, label: "Senaste 90 dagarna" },
  { days: 0, label: "Hela tiden" },
];

const R = 74;
const STROKE = 22;
const C = 2 * Math.PI * R;
const GAP = 8;

function insight(counts: { outcome: LeadOutcome; count: number }[], total: number): string {
  if (total === 0) return "Inga leads under perioden ännu. Nya dyker upp efter nästa sökning.";
  const top = [...counts].sort((a, b) => b.count - a.count)[0];
  const share = Math.round((top.count / total) * 100);
  const booked = counts.filter((c) => c.outcome === "booked" || c.outcome === "converted").reduce((s, c) => s + c.count, 0);
  return (
    `Flest leads har läget ”${outcomeLabel[top.outcome]}” (${share} %).` +
    (booked > 0 ? ` ${booked} har bokat möte eller blivit kund.` : " Inga bokade möten än, fortsätt följa upp.")
  );
}

/** Where leads are in the pipeline, as a ring of colored segments. */
export function PipelineDonut({ points }: { points: LeadPoint[] }) {
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<LeadOutcome | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, [range]);

  const inRange = points.filter((p) => range === 0 || p.age < range);
  const total = inRange.length;
  const counts = outcomeOrder.map((outcome) => ({ outcome, count: inRange.filter((p) => p.outcome === outcome).length }));
  const present = counts.filter((c) => c.count > 0);
  // Round line caps reach half a stroke past each end, so trim more than the stroke.
  const gap = present.length > 1 ? STROKE + GAP : 0;

  const segments = present.map((c, i) => {
    const before = present.slice(0, i).reduce((sum, p) => sum + p.count, 0);
    return { ...c, len: Math.max(gap ? 6 : 0.1, (c.count / total) * C - gap), offset: (before / total) * C };
  });

  const focus = hover ? counts.find((c) => c.outcome === hover) : undefined;

  return (
    <section className="panel animate-rise flex flex-col rounded-[2rem] p-6" style={{ animationDelay: "220ms" }} aria-labelledby="pipe-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="pipe-title" className="text-xl font-medium">
          Pipeline
        </h2>
        <label className="relative">
          <span className="sr-only">Period</span>
          <select
            value={range}
            onChange={(e) => {
              setDrawn(false);
              setRange(Number(e.target.value));
            }}
            className="appearance-none rounded-full border border-border bg-background/60 py-2 pr-9 pl-4 text-sm text-foreground focus:border-accent/60 focus:outline-none"
          >
            {ranges.map((r) => (
              <option key={r.days} value={r.days}>
                {r.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon width={16} height={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
        </label>
      </div>

      <div className="mt-5 flex flex-1 flex-wrap items-center justify-center gap-6 sm:flex-nowrap sm:justify-between">
        <div className="relative size-52 shrink-0">
          <svg viewBox="0 0 200 200" className="size-full -rotate-90" role="img" aria-label={`${total} leads fördelade på läge`}>
            <circle cx="100" cy="100" r={R} fill="none" stroke="rgb(255 255 255 / 0.05)" strokeWidth={STROKE} />
            {segments.map((s, i) => (
              <circle
                key={s.outcome}
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke={outcomeColor[s.outcome]}
                strokeWidth={hover === s.outcome ? STROKE + 6 : STROKE}
                strokeLinecap={present.length > 1 ? "round" : "butt"}
                strokeDasharray={`${drawn ? s.len : 0} ${C}`}
                strokeDashoffset={-s.offset - gap / 2}
                opacity={hover && hover !== s.outcome ? 0.35 : 1}
                onMouseEnter={() => setHover(s.outcome)}
                onMouseLeave={() => setHover(null)}
                style={{
                  transition: `stroke-dasharray 1s cubic-bezier(.2,.8,.2,1) ${i * 90}ms, stroke-width .25s, opacity .25s`,
                }}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-4xl font-medium tracking-tight">
                {focus ? focus.count : <CountUp key={range} value={total} />}
              </p>
              <p className="mt-1 text-sm text-muted">{focus ? outcomeLabel[focus.outcome] : "Totalt"}</p>
            </div>
          </div>
        </div>

        <ul className="min-w-36 space-y-2.5 text-sm">
          {counts.map((c) => (
            <li
              key={c.outcome}
              onMouseEnter={() => c.count > 0 && setHover(c.outcome)}
              onMouseLeave={() => setHover(null)}
              className={cx(
                "flex items-center gap-2.5 transition-opacity",
                c.count === 0 && "opacity-40",
                hover && hover !== c.outcome && "opacity-40",
              )}
            >
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: outcomeColor[c.outcome] }} />
              <span className="flex-1 text-foreground/85">{outcomeLabel[c.outcome]}</span>
              <span className="text-muted tabular-nums">{c.count}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-5 flex items-start gap-3 rounded-2xl border border-border bg-background/50 p-4 text-sm text-foreground/80">
        <LightbulbIcon width={18} height={18} className="mt-0.5 shrink-0 text-signal-yellow" />
        {insight(counts, total)}
      </p>
    </section>
  );
}
