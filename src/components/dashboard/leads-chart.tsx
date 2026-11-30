"use client";

import Link from "next/link";
import { useState } from "react";
import { percentChange, type Granularity, type Series } from "@/lib/domain/dashboard";
import { FilterIcon } from "../icons";
import { cx } from "../ui";
import { ChangePill, CountUp } from "./count-up";

const tabs: { id: Granularity; label: string; period: string }[] = [
  { id: "days", label: "Dagar", period: "de senaste 14 dagarna" },
  { id: "weeks", label: "Veckor", period: "de senaste 12 veckorna" },
  { id: "months", label: "Månader", period: "de senaste 12 månaderna" },
];

/** A round axis maximum that splits into four whole steps. */
function axisMax(values: number[]): number {
  const max = Math.max(4, ...values);
  const step = Math.ceil(max / 4);
  const magnitude = Math.pow(10, Math.floor(Math.log10(step)));
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= step && Number.isInteger(s)) ?? step;
  return nice * 4;
}

/** The headline card: leads found per day, week or month, with a highlighted bar. */
export function LeadsChart({ series }: { series: Record<Granularity, Series> }) {
  const [granularity, setGranularity] = useState<Granularity>("days");
  const data = series[granularity];
  const buckets = data.buckets;
  const [selected, setSelected] = useState<number>(buckets.length - 1);
  const max = axisMax(buckets.map((b) => b.value));
  const ticks = [4, 3, 2, 1, 0].map((i) => (max / 4) * i);
  const tab = tabs.find((t) => t.id === granularity)!;
  const change = percentChange(data.total, data.previousTotal);
  const active = buckets[selected] ?? buckets[buckets.length - 1];
  const before = buckets[selected - 1];
  const barChange = before ? percentChange(active.value, before.value) : null;

  function choose(next: Granularity) {
    setGranularity(next);
    setSelected(series[next].buckets.length - 1);
  }

  return (
    <section className="panel animate-rise flex min-w-0 flex-col rounded-[2rem] p-6 md:p-7" aria-labelledby="chart-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="chart-title" className="text-xl font-medium">
          Hittade leads
        </h2>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Period" className="flex rounded-full border border-border bg-background/60 p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={t.id === granularity}
                onClick={() => choose(t.id)}
                className={cx(
                  "rounded-full px-4 py-1.5 text-sm transition-all duration-300",
                  t.id === granularity ? "bg-foreground font-medium text-background shadow" : "text-muted hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Link
            href="/leads"
            aria-label="Filtrera leads"
            className="grid size-10 place-items-center rounded-full border border-border bg-background/60 text-muted transition-colors hover:text-foreground"
          >
            <FilterIcon width={18} height={18} />
          </Link>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="text-5xl font-medium tracking-tight md:text-6xl">
          <CountUp key={granularity} value={data.total} />
        </p>
        <ChangePill change={change} />
        <p className="text-sm text-muted">
          {data.previousTotal > 0 ? `mot ${data.previousTotal} perioden innan` : tab.period}
        </p>
      </div>

      <div className="mt-6 flex min-h-64 flex-1 gap-3">
        {/* Y axis */}
        <div className="flex w-8 flex-col justify-between pb-8 text-right text-xs text-muted" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {t}
            </span>
          ))}
        </div>

        <div className="relative flex min-w-0 flex-1">
          {data.total === 0 && (
            <p className="pointer-events-none absolute inset-x-0 top-1/3 z-10 text-center text-sm text-muted">
              Inga leads {tab.period} ännu. Nya dyker upp efter nästa sökning.
            </p>
          )}
          <ol
            key={granularity}
            className="flex min-w-0 flex-1 items-stretch gap-1 sm:gap-2.5"
            aria-label={`Hittade leads per ${tab.label.toLowerCase()}`}
          >
            {buckets.map((b, i) => {
              const isActive = i === selected;
              const height = Math.max(6, (b.value / max) * 100);
              return (
                <li
                  key={b.key}
                  className={cx(
                    "flex min-w-0 flex-1 flex-col items-center gap-3",
                    // Phones show the most recent seven bars.
                    i < buckets.length - 7 && "max-sm:hidden",
                  )}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setSelected(i)}
                    onFocus={() => setSelected(i)}
                    onClick={() => setSelected(i)}
                    aria-label={`${b.label}: ${b.value} leads`}
                    aria-pressed={isActive}
                    className="relative flex w-full flex-1 items-end focus-visible:outline-none"
                  >
                    <span
                      className={cx(
                        "animate-grow relative block w-full rounded-xl border transition-colors duration-300 sm:rounded-2xl",
                        isActive
                          ? "border-accent/60 bg-gradient-to-b from-[#8db9ff] to-accent-strong shadow-[0_0_40px_-6px_rgb(91_156_255/0.65)]"
                          : "hatch border-white/[0.07] bg-white/[0.02] hover:border-white/15",
                      )}
                      style={{ height: `${height}%`, animationDelay: `${i * 45}ms` }}
                    >
                      {/* Light cap at the top of each bar */}
                      {!isActive && (
                        <span aria-hidden className="absolute top-2 left-1/2 h-[3px] w-1/2 -translate-x-1/2 rounded-full bg-white/50" />
                      )}
                      {isActive && (
                        <>
                          {barChange !== null && (
                            <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full border-2 border-surface bg-accent px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white">
                              {barChange >= 0 ? "▲" : "▼"} {barChange >= 0 ? "+" : ""}
                              {barChange.toLocaleString("sv-SE")} %
                            </span>
                          )}
                          <span className="absolute inset-x-0 bottom-2 text-center text-xs font-semibold text-white sm:text-sm">
                            {b.value}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                  <span
                    className={cx(
                      "h-5 w-full truncate text-center text-[11px] transition-colors sm:text-sm",
                      isActive ? "text-foreground" : "text-muted",
                    )}
                  >
                    {b.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
