"use client";

import { useState } from "react";
import { percentChange, type DayActivity } from "@/lib/domain/dashboard";
import { ChartIcon, ChevronLeftIcon, ChevronRightIcon } from "../icons";
import { cx } from "../ui";
import { ChangePill, CountUp } from "./count-up";

const MONTHS = [
  "januari",
  "februari",
  "mars",
  "april",
  "maj",
  "juni",
  "juli",
  "augusti",
  "september",
  "oktober",
  "november",
  "december",
];
const WEEKDAYS = ["M", "T", "O", "T", "F", "L", "S"];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function monthTotals(activity: Record<string, DayActivity>, prefix: string): DayActivity {
  let leads = 0;
  let sent = 0;
  for (const [key, a] of Object.entries(activity)) {
    if (key.startsWith(prefix)) {
      leads += a.leads;
      sent += a.sent;
    }
  }
  return { leads, sent };
}

/** Month view: which days leads were found and messages sent. */
export function ActivityCalendar({ activity, today }: { activity: Record<string, DayActivity>; today: string }) {
  const [offset, setOffset] = useState(0);
  const base = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1));
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const prefix = `${year}-${pad(month + 1)}`;
  const prev = new Date(Date.UTC(year, month - 1, 1));
  const prevPrefix = `${prev.getUTCFullYear()}-${pad(prev.getUTCMonth() + 1)}`;

  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (base.getUTCDay() + 6) % 7; // Monday first
  const cells = Math.ceil((lead + daysInMonth) / 7) * 7;

  const totals = monthTotals(activity, prefix);
  const before = monthTotals(activity, prevPrefix);
  const change = percentChange(totals.leads, before.leads);

  return (
    <section className="panel animate-rise flex flex-col rounded-[2rem] p-6" style={{ animationDelay: "80ms" }} aria-labelledby="cal-title">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOffset((o) => o - 1)}
          aria-label="Föregående månad"
          className="grid size-9 place-items-center rounded-full border border-border bg-background/60 text-muted transition-colors hover:text-foreground"
        >
          <ChevronLeftIcon width={16} height={16} />
        </button>
        <h2 id="cal-title" className="text-lg font-medium capitalize" aria-live="polite">
          {MONTHS[month]} {year}
        </h2>
        <button
          type="button"
          onClick={() => setOffset((o) => o + 1)}
          disabled={offset >= 0}
          aria-label="Nästa månad"
          className="grid size-9 place-items-center rounded-full border border-border bg-background/60 text-muted transition-colors hover:text-foreground disabled:opacity-30"
        >
          <ChevronRightIcon width={16} height={16} />
        </button>
      </div>

      <div key={prefix} className="animate-rise mt-5 grid grid-cols-7 gap-1.5 text-center text-sm">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="pb-1 text-xs text-muted">
            {d}
          </span>
        ))}
        {Array.from({ length: cells }, (_, i) => {
          const day = i - lead + 1;
          if (day < 1 || day > daysInMonth) {
            return <span key={i} aria-hidden className="hatch aspect-square rounded-xl border border-white/[0.04]" />;
          }
          const key = `${prefix}-${pad(day)}`;
          const a = activity[key];
          const isToday = key === today;
          const future = key > today;
          const label = [
            `${day} ${MONTHS[month]}`,
            a?.leads ? `${a.leads} leads hittade` : "",
            a?.sent ? `${a.sent} meddelanden skickade` : "",
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <span
              key={i}
              title={label}
              aria-label={label}
              className={cx(
                "relative grid aspect-square place-items-center rounded-xl border text-sm transition-colors",
                isToday
                  ? "border-accent/60 bg-gradient-to-b from-accent to-accent-strong font-semibold text-white shadow-[0_0_24px_-4px_rgb(91_156_255/0.7)]"
                  : "border-white/[0.06] bg-surface-2 hover:border-white/15",
                future && "text-muted/60",
              )}
            >
              {day}
              {(a?.leads || a?.sent) && (
                <span aria-hidden className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-0.5">
                  {a.leads > 0 && <span className={cx("size-1 rounded-full", isToday ? "bg-white" : "bg-accent")} />}
                  {a.sent > 0 && <span className="size-1 rounded-full bg-signal-green" />}
                </span>
              )}
            </span>
          );
        })}
      </div>

      <div className="mt-3 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-accent" /> Leads hittade
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-signal-green" /> Meddelanden skickade
        </span>
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center gap-4 rounded-3xl border border-border bg-background/50 p-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-3 text-foreground">
            <ChartIcon />
          </span>
          <div className="min-w-0">
            <p className="flex items-start gap-2 text-3xl font-medium tracking-tight">
              <CountUp key={prefix} value={totals.leads} />
              <span className="pt-1">
                <ChangePill change={change} />
              </span>
            </p>
            <p className="text-xs text-muted">
              leads i {MONTHS[month]} · {totals.sent} skickade meddelanden
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
