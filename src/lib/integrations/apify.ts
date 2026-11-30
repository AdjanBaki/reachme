import type { SearchSettings, Workspace } from "../types";
import { IntegrationError } from "./errors";
import type { RawSignal } from "./types";

/**
 * LinkedIn post search through Apify, using the Store actor
 * "scary_good_apis/linkedin-search-posts" (no LinkedIn cookies needed).
 *
 * Documented on the actor page: input `query`, `maxResults`, `filters.posterType`;
 * output `content.text`, `timestamp` (epoch ms), `urn`, `poster.{type,name,title,
 * profileUrl,location{country,state,city}}`.
 * Not documented there: a date filter, a post URL field and language filters.
 * We therefore drop posts older than 30 days ourselves (Swedish volume is low), build the post URL from
 * the activity urn, and skip authors whose country is known and not Sweden.
 *
 * The suggested fallback actor (apimaestro) does not document its output, so
 * it is not used.
 */

export const APIFY_ACTOR = "scary_good_apis~linkedin-search-posts";
const RUN_URL = `https://api.apify.com/v2/actors/${APIFY_ACTOR}/run-sync-get-dataset-items`;

/** Prices from the actor page (USD), used for the estimate and the cost cap. */
export const APIFY_PRICE_PER_SEARCH = 0.05;
export const APIFY_PRICE_PER_POST = 0.0035;

export const DEFAULT_SEARCH: SearchSettings = { maxResultsPerKeyword: 25 };
export const MAX_RESULTS_LIMIT = 100;
export const MAX_KEYWORDS_PER_SCAN = 8;
export const MAX_POST_AGE_DAYS = 30;
const MAX_POST_AGE_MS = MAX_POST_AGE_DAYS * 24 * 60 * 60 * 1000;

export function searchSettings(settings?: Partial<SearchSettings>): SearchSettings {
  const value = Math.round(Number(settings?.maxResultsPerKeyword ?? DEFAULT_SEARCH.maxResultsPerKeyword));
  return { maxResultsPerKeyword: Number.isFinite(value) ? Math.max(1, Math.min(MAX_RESULTS_LIMIT, value)) : 25 };
}

/** Estimated Apify cost in USD for one scan with the given settings. */
export function estimateApifyCost(keywordCount: number, settings: SearchSettings): number {
  const keywords = Math.min(keywordCount, MAX_KEYWORDS_PER_SCAN);
  return keywords * (APIFY_PRICE_PER_SEARCH + settings.maxResultsPerKeyword * APIFY_PRICE_PER_POST);
}

interface ApifyPoster {
  type?: string;
  name?: string;
  title?: string;
  profileUrl?: string;
  location?: { country?: string; state?: string; city?: string };
  currentPosition?: { name?: string };
}

interface ApifyPost {
  urn?: string;
  timestamp?: number;
  content?: { text?: string };
  poster?: ApifyPoster;
}

const SWEDEN = /^(sweden|sverige|se)$/i;

export function isOutsideSweden(location: ApifyPoster["location"]): boolean {
  const country = location?.country?.trim();
  return Boolean(country) && !SWEDEN.test(country!);
}

/** Map one dataset item to a signal; null for companies, missing data or non-Swedish authors. */
export function toRawSignal(item: ApifyPost, now: Date = new Date()): RawSignal | null {
  const poster = item.poster;
  if (!poster || poster.type !== "Person" || !poster.name?.trim()) return null;
  const text = item.content?.text?.trim();
  if (!text) return null;
  if (!poster.profileUrl || !/linkedin\.com\/in\//i.test(poster.profileUrl)) return null;
  if (isOutsideSweden(poster.location)) return null;
  if (item.timestamp && now.getTime() - item.timestamp > MAX_POST_AGE_MS) return null;

  const loc = poster.location;
  const location = [loc?.city, loc?.state, loc?.country].filter((p) => p && p.trim()).join(", ");
  const headline = poster.title?.trim() ?? "";
  return {
    fullName: poster.name.trim(),
    headline,
    company: poster.currentPosition?.name?.trim() || companyFromHeadline(headline),
    location,
    profileUrl: poster.profileUrl,
    signal: {
      kind: "post",
      text,
      // The actor documents the activity urn but no post URL; this is LinkedIn's standard post address.
      url: item.urn?.startsWith("urn:li:activity:") ? `https://www.linkedin.com/feed/update/${item.urn}` : poster.profileUrl,
      postedAt: item.timestamp ? new Date(item.timestamp).toISOString() : now.toISOString(),
    },
  };
}

function companyFromHeadline(headline: string): string {
  const match = headline.match(/\s(?:på|at|@)\s+([^|,·•]+)/i);
  return match ? match[1].trim() : "";
}

export class ApifySearch {
  constructor(
    private readonly token: string,
    private readonly http: typeof fetch = (...args) => fetch(...args),
    private readonly now: () => Date = () => new Date(),
  ) {}

  private async runOnce(keyword: string, maxResults: number): Promise<ApifyPost[]> {
    const url = new URL(RUN_URL);
    // Hard cost cap per run, slightly above the expected price.
    const cap = APIFY_PRICE_PER_SEARCH + maxResults * APIFY_PRICE_PER_POST;
    url.searchParams.set("maxTotalChargeUsd", (Math.ceil(cap * 1.1 * 100) / 100).toFixed(2));
    url.searchParams.set("timeout", "240");

    let response: Response;
    try {
      response = await this.http(url, {
        method: "POST",
        headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
        body: JSON.stringify({ query: keyword, maxResults, filters: { posterType: "Person" } }),
        signal: AbortSignal.timeout(300_000),
      });
    } catch (cause) {
      throw new IntegrationError("Kunde inte nå Apify. Kontrollera internetanslutningen och försök igen.", { cause });
    }
    if (!response.ok) {
      let type: string | undefined;
      try {
        type = ((await response.json()) as { error?: { type?: string } }).error?.type;
      } catch {
        // Not JSON.
      }
      throw new IntegrationError(apifyErrorMessage(response.status, type));
    }
    const data = (await response.json()) as unknown;
    return Array.isArray(data) ? (data as ApifyPost[]) : [];
  }

  async searchSignals(workspace: Workspace): Promise<RawSignal[]> {
    const { maxResultsPerKeyword } = searchSettings(workspace.search);
    const results: RawSignal[] = [];
    const seen = new Set<string>();
    for (const keyword of workspace.keywords.slice(0, MAX_KEYWORDS_PER_SCAN)) {
      const items = await this.runOnce(keyword, maxResultsPerKeyword);
      for (const item of items) {
        const signal = toRawSignal(item, this.now());
        if (!signal) continue;
        const key = signal.signal?.url ?? signal.profileUrl;
        if (seen.has(key)) continue;
        seen.add(key);
        results.push(signal);
      }
    }
    return results;
  }
}

export function apifyErrorMessage(status: number, type?: string): string {
  if (status === 401 || type === "invalid-token" || type === "token-not-provided") {
    return "Apify godkände inte nyckeln. Kontrollera APIFY_TOKEN i .env.local.";
  }
  if (status === 402) return "Apify-kontot saknar krediter. Fyll på i Apifys kontrollpanel.";
  if (status === 408) return "Sökningen hos Apify tog för lång tid. Försök igen eller sänk antalet träffar per sökord.";
  if (status === 429) return "Apify tar emot för många anrop just nu. Försök igen om en stund.";
  if (status === 400) return "Apify godtog inte sökningen. Kontrollera sökorden.";
  return `Apify svarade med fel (${status}). Försök igen senare.`;
}
