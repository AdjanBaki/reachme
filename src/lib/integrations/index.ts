import Anthropic from "@anthropic-ai/sdk";
import { readIntegrationConfig, type IntegrationConfig } from "../config";
import { AnthropicAiProvider } from "./anthropic-ai";
import { ApifySearch } from "./apify";
import { UnipileLinkedInProvider } from "./unipile";
import {
  standInAi,
  standInBilling,
  standInContacts,
  standInEmail,
  standInLinkedIn,
} from "./standins";
import type { AiProvider, BillingProvider, ContactProvider, EmailProvider, LinkedInProvider } from "./types";

export interface Integrations {
  linkedin: LinkedInProvider;
  ai: AiProvider;
  contacts: ContactProvider;
  email: EmailProvider;
  billing: BillingProvider;
}

/**
 * Pick the real provider for each service whose keys are configured,
 * otherwise the offline stand-in.
 */
export function createIntegrations(config: IntegrationConfig): Integrations {
  const ai = config.anthropic
    ? new AnthropicAiProvider({
        client: new Anthropic({ apiKey: config.anthropic.apiKey }),
        model: config.anthropic.model,
      })
    : standInAi;

  // Search: Apify if configured, else Unipile, else stand-in.
  // Sending: Unipile only when configured and explicitly enabled, else manual.
  const unipile = config.unipile ? new UnipileLinkedInProvider(config.unipile) : null;
  const apify = config.apify ? new ApifySearch(config.apify.token) : null;
  const sender = unipile && config.unipileSendEnabled ? unipile : standInLinkedIn;
  const linkedin: LinkedInProvider = {
    automated: sender.automated,
    searchSignals: (workspace) => (apify ?? unipile ?? standInLinkedIn).searchSignals(workspace),
    send: (item, lead) => sender.send(item, lead),
  };

  return {
    linkedin,
    ai,
    contacts: standInContacts,
    email: standInEmail,
    billing: standInBilling,
  };
}

export const integrations: Integrations = createIntegrations(readIntegrationConfig());

export type * from "./types";
