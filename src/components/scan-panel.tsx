"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { addPost, saveTargeting, type ScanState, type TargetingState } from "@/lib/actions/scan";
import { CollectingLeads, type CollectPhase } from "./collecting-leads";
import { Button, Card, Notice, cx, inputClass } from "./ui";

function Result({ state }: { state: ScanState }) {
  if (state.error) return <Notice tone="danger">{state.error}</Notice>;
  if (state.message) return <Notice tone="success">{state.message}</Notice>;
  return null;
}

export interface TargetingProfile {
  offer: string;
  idealCustomer: string;
  keywords: string[];
  minFitScore: number;
  maxResultsPerKeyword: number;
}

export interface SearchLimits {
  maxKeywords: number;
  maxResults: number;
  pricePerSearch: number;
  pricePerPost: number;
  usesApify: boolean;
}

const labelClass = "mb-2.5 block text-sm font-medium text-foreground/80";

/** Keywords as removable chips; Enter or comma adds one. */
function KeywordInput({ value, onChange, maxUsed }: { value: string[]; onChange: (next: string[]) => void; maxUsed: number }) {
  const [draft, setDraft] = useState("");

  function add(raw: string) {
    const word = raw.trim();
    setDraft("");
    if (!word || value.some((k) => k.toLowerCase() === word.toLowerCase())) return;
    onChange([...value, word]);
  }

  return (
    <div className="flex min-h-[8.5rem] flex-wrap content-start gap-2 rounded-2xl border border-border bg-surface-2 p-3.5 transition-colors focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/20">
      {value.map((k, i) => (
        <span
          key={k}
          title={i >= maxUsed ? `Bara de ${maxUsed} första sökorden används i en sökning` : undefined}
          className={cx(
            "inline-flex items-center gap-1.5 rounded-full py-1.5 pr-1.5 pl-3.5 text-sm",
            i < maxUsed ? "bg-accent-soft text-accent" : "bg-white/[0.05] text-muted line-through",
          )}
        >
          {k}
          <button
            type="button"
            onClick={() => onChange(value.filter((x) => x !== k))}
            aria-label={`Ta bort ${k}`}
            className="grid size-5 place-items-center rounded-full hover:bg-white/10"
          >
            ×
          </button>
        </span>
      ))}
      <input
        id="keyword-input"
        value={draft}
        onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value.slice(0, -1)) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => add(draft)}
        placeholder={value.length ? "Lägg till…" : "t.ex. brandskydd, SBA"}
        className="min-w-32 flex-1 bg-transparent px-2 py-1.5 text-sm placeholder:text-muted focus:outline-none"
      />
    </div>
  );
}

/**
 * The search profile and "Sök nu" in one place: what you sell, who you want,
 * keywords, match threshold and posts per keyword, saved together with the
 * search. Also the manual way in: paste a LinkedIn post.
 */
export function ScanPanel({
  linkedinConnected,
  lastScan,
  profile,
  limits,
}: {
  linkedinConnected: boolean;
  lastScan?: string;
  profile: TargetingProfile;
  limits: SearchLimits;
}) {
  const [scanState, scanAction, scanning] = useActionState<TargetingState, FormData>(saveTargeting, {});
  const [postState, postAction, adding] = useActionState<ScanState, FormData>(addPost, {});

  const [keywords, setKeywords] = useState(profile.keywords);
  const [minScore, setMinScore] = useState(profile.minFitScore);
  const [perKeyword, setPerKeyword] = useState(profile.maxResultsPerKeyword);
  const [intent, setIntent] = useState<"save" | "scan">("scan");

  // The "Samlar leads" overlay follows a search: shown while it runs, then a
  // short celebration when it finished well. Errors close it and show below.
  const [phase, setPhase] = useState<CollectPhase | null>(null);
  const [wasScanning, setWasScanning] = useState(false);
  if (scanning !== wasScanning) {
    setWasScanning(scanning);
    if (scanning) setPhase(intent === "scan" ? "loading" : null);
    else setPhase(scanState.scanned && !scanState.error ? "done" : null);
  }

  // Demo: plays the same animation with no search, so it costs nothing.
  const [demo, setDemo] = useState(false);
  const close = useCallback(() => {
    setPhase(null);
    setDemo(false);
  }, []);
  useEffect(() => {
    if (demo && phase === "loading") {
      const timer = setTimeout(() => setPhase("done"), 9000);
      return () => clearTimeout(timer);
    }
    if (phase !== "done") return;
    const timer = setTimeout(close, 9000);
    return () => clearTimeout(timer);
  }, [phase, demo, close]);

  const used = Math.min(keywords.length, limits.maxKeywords);
  const per = Math.max(1, Math.min(limits.maxResults, Number.isFinite(perKeyword) ? perKeyword : 1));
  const cost = used * (limits.pricePerSearch + per * limits.pricePerPost);
  const busy = scanning || phase !== null;

  return (
    <Card className="mb-8 space-y-8 p-6 sm:p-9">
      {phase && (
        <CollectingLeads
          phase={phase}
          message={demo ? "Det här var en demo. Ingen sökning gjordes och inga leads lades till." : scanState.message}
          onClose={close}
        />
      )}

      <form action={scanAction} className="space-y-8">
        <input type="hidden" name="keywords" value={keywords.join(", ")} />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-medium tracking-tight">Hitta nya leads</h2>
            <p className="mt-1.5 text-sm text-muted">
              {linkedinConnected
                ? "Ställ in vad du letar efter och sök bland nya inlägg på LinkedIn."
                : "LinkedIn är inte inkopplat. Sök nu använder exempeldata."}
              {lastScan && ` Senast: ${lastScan}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setDemo(true);
                setPhase("loading");
              }}
              title="Visar laddningen utan att söka, kostar inga krediter"
            >
              Testa animationen
            </Button>
            <Button type="submit" name="intent" value="save" disabled={busy} onClick={() => setIntent("save")}>
              {scanning && intent === "save" ? "Sparar…" : "Spara"}
            </Button>
            <Button type="submit" name="intent" value="scan" variant="primary" disabled={busy} onClick={() => setIntent("scan")}>
              {scanning && intent === "scan" ? "Söker…" : "Sök nu"}
            </Button>
          </div>
        </div>

        <div className="grid gap-x-10 gap-y-7 lg:grid-cols-2">
          <div className="space-y-7">
            <div>
              <label htmlFor="offer" className={labelClass}>
                Vad ni säljer
              </label>
              <textarea id="offer" name="offer" rows={3} defaultValue={profile.offer} required className={cx(inputClass, "resize-none py-3.5")} />
            </div>
            <div>
              <label htmlFor="idealCustomer" className={labelClass}>
                Er idealkund <span className="font-normal">(roll, bransch, storlek, region)</span>
              </label>
              <textarea
                id="idealCustomer"
                name="idealCustomer"
                rows={3}
                defaultValue={profile.idealCustomer}
                required
                className={cx(inputClass, "resize-none py-3.5")}
              />
            </div>
          </div>

          <div className="space-y-7">
            <div>
              <label htmlFor="keyword-input" className={labelClass}>
                Sökord <span className="font-normal">({used} av max {limits.maxKeywords} används per sökning)</span>
              </label>
              <KeywordInput value={keywords} onChange={setKeywords} maxUsed={limits.maxKeywords} />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_9rem] items-start gap-6">
              <div>
                <label htmlFor="minFitScore" className={labelClass}>
                  Lägsta matchning <span className="font-semibold text-foreground">{minScore} %</span>
                </label>
                <input
                  id="minFitScore"
                  name="minFitScore"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={minScore}
                  onChange={(e) => setMinScore(Number(e.target.value))}
                  className="mt-4 w-full accent-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="maxResultsPerKeyword" className={labelClass}>
                  Inlägg per sökord
                </label>
                <input
                  id="maxResultsPerKeyword"
                  name="maxResultsPerKeyword"
                  type="number"
                  min={1}
                  max={limits.maxResults}
                  value={perKeyword}
                  onChange={(e) => setPerKeyword(Number(e.target.value))}
                  className={cx(inputClass, "py-3")}
                />
              </div>
            </div>
            <p className="rounded-2xl border border-border bg-background/40 px-4 py-3 text-sm text-muted">
              Läser högst {used * per} inlägg per sökning
              {limits.usesApify && <> · cirka {cost.toFixed(2)} USD hos Apify</>} · AI-bedömning ungefär 1 cent per nytt
              inlägg.
            </p>
          </div>
        </div>
      </form>
      <Result state={scanState} />

      <details className="group">
        <summary className="cursor-pointer text-sm font-medium text-accent">Lägg till ett inlägg du hittat själv</summary>
        <form action={postAction} className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="post-profile" className={labelClass}>
                Profiladress
              </label>
              <input id="post-profile" name="profileUrl" placeholder="linkedin.com/in/namn" required className={inputClass} />
            </div>
            <div>
              <label htmlFor="post-name" className={labelClass}>
                Namn
              </label>
              <input id="post-name" name="fullName" required className={inputClass} />
            </div>
            <div>
              <label htmlFor="post-headline" className={labelClass}>
                Titel (valfritt)
              </label>
              <input id="post-headline" name="headline" placeholder="VD på Företaget AB" className={inputClass} />
            </div>
            <div>
              <label htmlFor="post-url" className={labelClass}>
                Länk till inlägget (valfritt)
              </label>
              <input id="post-url" name="postUrl" placeholder="https://www.linkedin.com/posts/…" className={inputClass} />
            </div>
          </div>
          <div>
            <label htmlFor="post-text" className={labelClass}>
              Inläggets text
            </label>
            <textarea id="post-text" name="text" rows={4} required className={inputClass} />
          </div>
          <Result state={postState} />
          <Button type="submit" disabled={adding}>
            {adding ? "Bedömer…" : "Bedöm och lägg till"}
          </Button>
        </form>
      </details>
    </Card>
  );
}
