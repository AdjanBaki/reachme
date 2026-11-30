/**
 * Reads integration settings from the environment (`.env.local` in development).
 * Only reports whether keys are present; key values are never exposed or logged.
 */

export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";

export interface IntegrationConfig {
  anthropic: { apiKey: string; model: string } | null;
  /** dsn is the API base address; empty means Unipile's default v2 address. */
  unipile: { apiKey: string; dsn: string; accountId: string } | null;
  apify: { token: string } | null;
  /** Automatic sending via Unipile is opt-in (UNIPILE_SEND_ENABLED=true). */
  unipileSendEnabled: boolean;
}

function value(env: Record<string, string | undefined>, name: string): string | undefined {
  const v = env[name]?.trim();
  return v ? v : undefined;
}

export function readIntegrationConfig(env: Record<string, string | undefined> = process.env): IntegrationConfig {
  const anthropicKey = value(env, "ANTHROPIC_API_KEY");
  const unipileKey = value(env, "UNIPILE_API_KEY");
  const unipileDsn = value(env, "UNIPILE_DSN");
  const unipileAccount = value(env, "UNIPILE_ACCOUNT_ID");
  const apifyToken = value(env, "APIFY_TOKEN");

  return {
    anthropic: anthropicKey
      ? { apiKey: anthropicKey, model: value(env, "ANTHROPIC_MODEL") ?? DEFAULT_ANTHROPIC_MODEL }
      : null,
    unipile:
      unipileKey && unipileAccount ? { apiKey: unipileKey, dsn: unipileDsn ?? "", accountId: unipileAccount } : null,
    apify: apifyToken ? { token: apifyToken } : null,
    unipileSendEnabled: value(env, "UNIPILE_SEND_ENABLED")?.toLowerCase() === "true",
  };
}

export interface IntegrationStatus {
  ai: boolean;
  linkedin: boolean;
  /** Where LinkedIn posts are searched. */
  search: "apify" | "unipile" | "standin";
  /** Whether approved items are sent automatically or by hand. */
  sending: "unipile" | "manual";
}

export function integrationStatus(config: IntegrationConfig = readIntegrationConfig()): IntegrationStatus {
  return {
    ai: config.anthropic !== null,
    linkedin: config.unipile !== null,
    search: config.apify ? "apify" : config.unipile ? "unipile" : "standin",
    sending: config.unipile && config.unipileSendEnabled ? "unipile" : "manual",
  };
}
