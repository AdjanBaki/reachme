import { describe, expect, it, vi } from "vitest";
import { readIntegrationConfig, integrationStatus } from "../config";
import { sampleWorkspace } from "../sample-data";
import { ApifySearch, estimateApifyCost, searchSettings, toRawSignal } from "./apify";

const now = new Date("2026-11-30T12:00:00Z");
const recent = now.getTime() - 2 * 24 * 60 * 60 * 1000;

function post(overrides: Record<string, unknown> = {}, poster: Record<string, unknown> = {}) {
  return {
    urn: "urn:li:activity:7250170481335758841",
    timestamp: recent,
    content: { text: "Vi flyttar till nya lokaler i januari och behöver se över brandskyddet." },
    poster: {
      type: "Person",
      name: "Karin Berg",
      title: "Fastighetschef på Norrhus AB",
      profileUrl: "https://www.linkedin.com/in/karin-berg",
      location: { country: "Sweden", state: "Stockholm County", city: "Stockholm" },
      ...poster,
    },
    ...overrides,
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("toRawSignal", () => {
  it("maps a Swedish person's post", () => {
    expect(toRawSignal(post(), now)).toEqual({
      fullName: "Karin Berg",
      headline: "Fastighetschef på Norrhus AB",
      company: "Norrhus AB",
      location: "Stockholm, Stockholm County, Sweden",
      profileUrl: "https://www.linkedin.com/in/karin-berg",
      signal: {
        kind: "post",
        text: "Vi flyttar till nya lokaler i januari och behöver se över brandskyddet.",
        url: "https://www.linkedin.com/feed/update/urn:li:activity:7250170481335758841",
        postedAt: new Date(recent).toISOString(),
      },
    });
  });

  it("skips authors in another country but keeps unknown locations", () => {
    expect(toRawSignal(post({}, { location: { country: "Norway" } }), now)).toBeNull();
    // The actor returns ISO country codes.
    expect(toRawSignal(post({}, { location: { country: "DK" } }), now)).toBeNull();
    expect(toRawSignal(post({}, { location: { country: "SE" } }), now)).not.toBeNull();
    expect(toRawSignal(post({}, { location: undefined }), now)?.location).toBe("");
  });

  it("skips companies, empty posts and posts older than 30 days", () => {
    expect(toRawSignal(post({}, { type: "Company" }), now)).toBeNull();
    expect(toRawSignal(post({ content: { text: " " } }), now)).toBeNull();
    expect(toRawSignal(post({ timestamp: now.getTime() - 20 * 24 * 60 * 60 * 1000 }), now)).not.toBeNull();
    expect(toRawSignal(post({ timestamp: now.getTime() - 31 * 24 * 60 * 60 * 1000 }), now)).toBeNull();
  });
});

describe("ApifySearch", () => {
  it("runs the actor once per keyword with a cost cap and bearer token", async () => {
    const http = vi.fn().mockImplementation(async () => json([post(), post({}, { type: "Company" })]));
    const search = new ApifySearch("test-token", http, () => now);
    const signals = await search.searchSignals({ ...sampleWorkspace, keywords: ["brandsyn", "ny fastighetschef"] });

    expect(http).toHaveBeenCalledTimes(2);
    // The same post found by both keywords is kept once.
    expect(signals).toHaveLength(1);

    const [url, init] = http.mock.calls[0];
    const parsed = new URL(String(url));
    expect(parsed.origin + parsed.pathname).toBe(
      "https://api.apify.com/v2/actors/scary_good_apis~linkedin-search-posts/run-sync-get-dataset-items",
    );
    expect(parsed.searchParams.get("token")).toBeNull();
    expect(Number(parsed.searchParams.get("maxTotalChargeUsd"))).toBeGreaterThan(0);
    expect(init.headers.authorization).toBe("Bearer test-token");
    expect(JSON.parse(init.body)).toEqual({ query: "brandsyn", maxResults: 25, filters: { posterType: "Person" } });
  });

  it("uses the configured number of posts per keyword", async () => {
    const http = vi.fn().mockResolvedValue(json([]));
    const search = new ApifySearch("t", http, () => now);
    await search.searchSignals({ ...sampleWorkspace, keywords: ["brandsyn"], search: { maxResultsPerKeyword: 10 } });
    expect(JSON.parse(http.mock.calls[0][1].body).maxResults).toBe(10);
  });

  it("turns API errors into Swedish messages", async () => {
    const http = vi.fn().mockResolvedValue(json({ error: { type: "invalid-token", message: "x" } }, 401));
    const search = new ApifySearch("bad", http, () => now);
    await expect(search.searchSignals({ ...sampleWorkspace, keywords: ["brandsyn"] })).rejects.toMatchObject({
      userMessage: expect.stringContaining("APIFY_TOKEN"),
    });
  });
});

describe("cost and settings", () => {
  it("estimates the cost of a scan", () => {
    // 6 keywords × (0.05 + 25 × 0.0035) = 0.825 USD
    expect(estimateApifyCost(6, { maxResultsPerKeyword: 25 })).toBeCloseTo(0.825);
  });
  it("defaults to 25 and caps the number of posts", () => {
    expect(searchSettings().maxResultsPerKeyword).toBe(25);
    expect(searchSettings({ maxResultsPerKeyword: 500 }).maxResultsPerKeyword).toBe(100);
  });
});

describe("provider selection", () => {
  it("searches with Apify and sends manually unless Unipile sending is enabled", () => {
    const env = { APIFY_TOKEN: "a", UNIPILE_API_KEY: "u", UNIPILE_ACCOUNT_ID: "acc_1" };
    expect(integrationStatus(readIntegrationConfig(env))).toMatchObject({ search: "apify", sending: "manual" });
    expect(integrationStatus(readIntegrationConfig({ ...env, UNIPILE_SEND_ENABLED: "true" })).sending).toBe("unipile");
    expect(integrationStatus(readIntegrationConfig({})).search).toBe("standin");
  });
});
