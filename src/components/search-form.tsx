"use client";

import { useActionState, useState } from "react";
import { saveSearchSettings, type SendingFormState } from "@/lib/actions/sending";
import { Button, Notice, inputClass } from "./ui";

/** How many posts to fetch per keyword, with a live cost estimate for Apify. */
export function SearchForm({
  initial,
  max,
  keywordCount,
  pricePerSearch,
  pricePerPost,
  usesApify,
}: {
  initial: number;
  max: number;
  keywordCount: number;
  pricePerSearch: number;
  pricePerPost: number;
  usesApify: boolean;
}) {
  const [state, action, pending] = useActionState<SendingFormState, FormData>(saveSearchSettings, {});
  const [value, setValue] = useState(initial);
  const perKeyword = Math.max(1, Math.min(max, Number.isFinite(value) ? value : 1));
  const apifyCost = keywordCount * (pricePerSearch + perKeyword * pricePerPost);
  const posts = keywordCount * perKeyword;

  return (
    <form action={action} className="space-y-3">
      <div className="max-w-xs space-y-1.5">
        <label htmlFor="maxResultsPerKeyword" className="block text-sm font-medium">
          Inlägg per sökord
        </label>
        <input
          id="maxResultsPerKeyword"
          name="maxResultsPerKeyword"
          type="number"
          min={1}
          max={max}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className={inputClass}
        />
      </div>
      <p className="text-sm text-muted">
        En sökning läser högst {posts} inlägg ({keywordCount} sökord × {perKeyword}).
        {usesApify && <> Uppskattad kostnad hos Apify: cirka {apifyCost.toFixed(2)} USD per sökning.</>} AI-bedömningen
        tillkommer, ungefär 1 cent per bedömt inlägg med standardmodellen. Redan kända och spärrade personer bedöms inte.
      </p>
      {state.error && <Notice tone="danger">{state.error}</Notice>}
      {state.message && !state.error && <Notice tone="success">{state.message}</Notice>}
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Sparar…" : "Spara"}
      </Button>
    </form>
  );
}
