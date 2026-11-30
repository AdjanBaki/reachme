"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { buttonClass, cx } from "./ui";

export type CollectPhase = "loading" | "done";

const steps = [
  "Söker bland nya inlägg på LinkedIn",
  "Läser vad folk skriver",
  "AI bedömer hur väl de matchar",
  "Sorterar fram de bästa leadsen",
  "Skriver utkast till kontaktförfrågan",
];

const MIN_LOADING_MS = 3500;

const burstColors = ["#5b9cff", "#3ccf7a", "#f2c94c", "#b39dff", "#ff8a3d", "#ffffff"];

/** A friendly assistant bot fetching lead cards from the feed and filing them away. */
function Scene() {
  return (
    <svg viewBox="0 0 420 230" className="collect-scene w-full" aria-hidden>
      <defs>
        <linearGradient id="cl-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34343c" />
          <stop offset="1" stopColor="#131316" />
        </linearGradient>
        <linearGradient id="cl-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#25252b" />
          <stop offset="1" stopColor="#16161a" />
        </linearGradient>
        <linearGradient id="cl-floor" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5b9cff" stopOpacity="0" />
          <stop offset=".5" stopColor="#5b9cff" stopOpacity=".5" />
          <stop offset="1" stopColor="#5b9cff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="cl-glow">
          <stop offset="0" stopColor="#5b9cff" stopOpacity=".55" />
          <stop offset="1" stopColor="#5b9cff" stopOpacity="0" />
        </radialGradient>
        <filter id="cl-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Floor */}
      <rect x="20" y="199" width="380" height="1.5" fill="url(#cl-floor)" />

      {/* Feed tray with lead cards */}
      <g>
        <rect x="48" y="132" width="64" height="40" rx="6" fill="#202026" stroke="rgb(255 255 255 / .08)" transform="rotate(-8 80 152)" />
        <rect x="52" y="128" width="64" height="40" rx="6" fill="#26262d" stroke="rgb(255 255 255 / .1)" transform="rotate(5 84 148)" />
        <g className="collect-tray-card">
          <rect x="50" y="124" width="64" height="40" rx="6" fill="#2e2e36" stroke="rgb(91 156 255 / .45)" />
          <circle cx="63" cy="137" r="6" fill="#5b9cff" />
          <rect x="74" y="133" width="30" height="4" rx="2" fill="rgb(255 255 255 / .55)" />
          <rect x="74" y="140" width="20" height="3" rx="1.5" fill="rgb(255 255 255 / .25)" />
          <rect x="58" y="150" width="46" height="3" rx="1.5" fill="rgb(255 255 255 / .18)" />
        </g>
        <path d="M34 160h96l-8 40H42z" fill="url(#cl-metal)" stroke="rgb(255 255 255 / .1)" />
        <path d="M34 160h96" stroke="#5b9cff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
        <text x="82" y="186" textAnchor="middle" fontSize="10" fill="rgb(255 255 255 / .45)" fontWeight="600" letterSpacing=".08em">
          INLÄGG
        </text>
        {/* Sparks rising from the feed */}
        {[0, 0.8, 1.6].map((delay, i) => (
          <circle
            key={i}
            className="collect-spark"
            cx={60 + i * 22}
            cy={150}
            r={2.2}
            fill={i === 1 ? "#b39dff" : "#5b9cff"}
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </g>

      {/* Filing cabinet */}
      <g>
        <rect x="300" y="66" width="86" height="134" rx="10" fill="url(#cl-metal)" stroke="rgb(255 255 255 / .1)" />
        <g>
          <rect x="306" y="74" width="74" height="36" rx="6" fill="#1d1d22" stroke="rgb(255 255 255 / .07)" />
          <rect x="333" y="88" width="20" height="4" rx="2" fill="rgb(255 255 255 / .35)" />
        </g>
        <g className="collect-drawer">
          <rect x="306" y="115" width="74" height="36" rx="6" fill="#222229" stroke="rgb(91 156 255 / .45)" />
          <rect x="333" y="129" width="20" height="4" rx="2" fill="#5b9cff" />
          <rect className="collect-drawer-glow" x="306" y="115" width="74" height="36" rx="6" fill="#5b9cff" fillOpacity=".25" />
        </g>
        <g>
          <rect x="306" y="156" width="74" height="36" rx="6" fill="#1d1d22" stroke="rgb(255 255 255 / .07)" />
          <rect x="333" y="170" width="20" height="4" rx="2" fill="rgb(255 255 255 / .35)" />
        </g>
      </g>

      {/* The bot */}
      <g className="collect-travel">
        <ellipse cx="170" cy="199" rx="26" ry="4.5" fill="#000" opacity=".55" filter="url(#cl-soft)" />
        <g className="collect-bob">
          <circle cx="170" cy="120" r="56" fill="url(#cl-glow)" />
          <g className="collect-tilt">
            {/* antenna */}
            <path d="M170 86V74" stroke="rgb(255 255 255 / .35)" strokeWidth="2.5" strokeLinecap="round" />
            <circle className="collect-antenna" cx="170" cy="70" r="4.5" fill="#5b9cff" />
            {/* arms */}
            <circle cx="135" cy="134" r="7" fill="#26262d" stroke="rgb(255 255 255 / .12)" />
            <circle cx="205" cy="134" r="7" fill="#26262d" stroke="rgb(255 255 255 / .12)" />
            {/* body */}
            <circle cx="170" cy="120" r="34" fill="url(#cl-body)" stroke="rgb(255 255 255 / .14)" />
            <path d="M146 104a30 30 0 0 1 30-14" stroke="rgb(255 255 255 / .25)" strokeWidth="2" strokeLinecap="round" fill="none" />
            {/* visor and eyes */}
            <rect x="148" y="106" width="44" height="24" rx="12" fill="#090b12" stroke="rgb(91 156 255 / .4)" />
            <rect className="collect-eye" x="158" y="112" width="7" height="12" rx="3.5" fill="#8db9ff" />
            <rect className="collect-eye" x="175" y="112" width="7" height="12" rx="3.5" fill="#8db9ff" />
            <path d="M163 140q7 4 14 0" stroke="#5b9cff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
          {/* the lead card being carried */}
          <g className="collect-card">
            <rect x="186" y="122" width="46" height="30" rx="5" fill="#2e2e36" stroke="#5b9cff" strokeOpacity=".8" />
            <circle cx="196" cy="132" r="4.5" fill="#3ccf7a" />
            <rect x="204" y="129" width="20" height="3.5" rx="1.75" fill="rgb(255 255 255 / .6)" />
            <rect x="204" y="135" width="13" height="2.5" rx="1.25" fill="rgb(255 255 255 / .3)" />
            <rect x="192" y="143" width="34" height="2.5" rx="1.25" fill="rgb(255 255 255 / .2)" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function Celebration() {
  return (
    <div className="relative mx-auto grid h-[230px] w-full place-items-center" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => {
        const star = i % 3 === 0;
        return (
          <span
            key={i}
            className="collect-burst absolute top-1/2 left-1/2"
            style={
              {
                "--angle": `${(360 / 18) * i}deg`,
                "--dist": `${-80 - (i % 4) * 18}px`,
                animationDelay: `${120 + (i % 5) * 40}ms`,
              } as React.CSSProperties
            }
          >
            {star ? (
              <svg viewBox="0 0 24 24" width={16} height={16} className="-translate-x-1/2 -translate-y-1/2">
                <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill={burstColors[i % 6]} />
              </svg>
            ) : (
              <span
                className="block size-2 -translate-x-1/2 -translate-y-1/2 rounded-sm"
                style={{ background: burstColors[i % 6] }}
              />
            )}
          </span>
        );
      })}
      <span className="collect-pop grid size-28 place-items-center rounded-full bg-gradient-to-b from-[#5fe39a] to-[#22a35a] shadow-[0_0_60px_-6px_rgb(60_207_122/0.8)]">
        <svg viewBox="0 0 24 24" width={52} height={52} fill="none" stroke="#04140a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
    </div>
  );
}

/**
 * Full-screen "Samlar leads" moment while a search runs. Progress is an
 * estimate that slows down near the end, and jumps to 100 % when results arrive.
 */
export function CollectingLeads({
  phase,
  message,
  onClose,
}: {
  phase: CollectPhase;
  message?: string;
  onClose: () => void;
}) {
  const [progress, setProgress] = useState(4);
  const [step, setStep] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Quick searches still show the scene for a moment before the celebration.
  const [openedAt] = useState(() => Date.now());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (phase !== "done") return;
    const timer = setTimeout(() => setReady(true), Math.max(0, MIN_LOADING_MS - (Date.now() - openedAt)));
    return () => clearTimeout(timer);
  }, [phase, openedAt]);
  const done = phase === "done" && ready;

  useEffect(() => {
    if (done) return;
    const tick = setInterval(() => setProgress((p) => p + (94 - p) * 0.008), 150);
    const swap = setInterval(() => setStep((s) => (s + 1) % steps.length), 2400);
    return () => {
      clearInterval(tick);
      clearInterval(swap);
    };
  }, [done]);

  useEffect(() => {
    if (!done) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onClose]);

  const shown = done ? 100 : Math.round(progress);

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/75 p-4 backdrop-blur-md animate-[rise_.35s_ease-out_both]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="collect-title"
        className="panel w-full max-w-xl rounded-[2rem] px-6 pt-6 pb-7 sm:px-10"
      >
        {done ? <Celebration /> : <Scene />}

        <div className="mt-2 text-center" aria-live="polite">
          <h2 id="collect-title" className="text-2xl font-medium tracking-tight">
            {done ? (
              "Klart!"
            ) : (
              <>
                Samlar leads
                <span className="collect-dot">.</span>
                <span className="collect-dot" style={{ animationDelay: ".2s" }}>
                  .
                </span>
                <span className="collect-dot" style={{ animationDelay: ".4s" }}>
                  .
                </span>
              </>
            )}
          </h2>
          <p key={done ? "done" : step} className={cx("mt-1.5 min-h-5 text-sm text-muted", !done && "collect-status")}>
            {done ? message ?? "Sökningen är klar." : steps[step]}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <div
            className="relative h-3 flex-1 overflow-hidden rounded-full border border-border bg-background/70"
            role="progressbar"
            aria-label="Hur långt sökningen har kommit"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={shown}
          >
            <div
              className={cx(
                "relative h-full overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-out",
                done
                  ? "bg-signal-green shadow-[0_0_18px_rgb(60_207_122/0.8)]"
                  : "bg-gradient-to-r from-accent-strong to-[#8db9ff] shadow-[0_0_18px_rgb(91_156_255/0.8)]",
              )}
              style={{ width: `${shown}%` }}
            >
              {!done && <span className="collect-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />}
            </div>
          </div>
          <span className="w-12 text-right text-sm font-medium whitespace-nowrap tabular-nums">{shown} %</span>
        </div>

        {done && (
          <div className="mt-6 flex justify-center">
            <button ref={closeRef} type="button" onClick={onClose} className={buttonClass("primary", "px-6")}>
              Visa resultatet
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
