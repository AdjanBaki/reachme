import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchForm } from "@/components/search-form";
import { SendingForm } from "@/components/sending-form";
import { Badge, Button, Card, Loading, Notice, PageHeader } from "@/components/ui";
import { WorkspaceForm } from "@/components/workspace-form";
import { resumeSending } from "@/lib/actions/sending";
import { integrationStatus } from "@/lib/config";
import {
  APIFY_PRICE_PER_POST,
  APIFY_PRICE_PER_SEARCH,
  MAX_KEYWORDS_PER_SCAN,
  MAX_RESULTS_LIMIT,
  searchSettings,
} from "@/lib/integrations/apify";
import { sendingSettings } from "@/lib/domain/pacing";
import { formatDateTime } from "@/lib/labels";
import { getStore } from "@/lib/store";
import { DAILY_LIMITS } from "@/lib/types";

export const metadata: Metadata = { title: "Inställningar" };

async function SettingsForm() {
  const store = await getStore();
  const workspace = await store.getWorkspace();
  return <WorkspaceForm initial={workspace} mode="settings" />;
}

function StatusRow({ label, connected, value, hint }: { label: string; connected: boolean; value: string; hint: string }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span className="text-sm font-medium">{label}</span>
      <span className="flex items-center gap-2 text-xs text-muted">
        {!connected && <span>{hint}</span>}
        <Badge tone={connected ? "success" : "warning"}>{value}</Badge>
      </span>
    </li>
  );
}

async function Connections() {
  const store = await getStore();
  const status = integrationStatus();
  const workspace = await store.getWorkspace();
  const paused = workspace.sendingState?.pausedAt;
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-border">
        <StatusRow label="AI" connected={status.ai} value={status.ai ? "Inkopplad" : "Exempelläge"} hint="Lägg in ANTHROPIC_API_KEY i .env.local" />
        <StatusRow
          label="Sökning på LinkedIn"
          connected={status.search !== "standin"}
          value={status.search === "apify" ? "Apify" : status.search === "unipile" ? "Unipile" : "Exempelläge"}
          hint="Lägg in APIFY_TOKEN eller Unipile-nycklarna i .env.local"
        />
        <StatusRow
          label="Utskick på LinkedIn"
          connected={status.sending === "unipile"}
          value={status.sending === "unipile" ? "Automatiskt via Unipile" : "Manuellt"}
          hint={
            status.linkedin
              ? "Sätt UNIPILE_SEND_ENABLED=true när Unipile-abonnemanget är aktivt"
              : "Kopiera och öppna profil, skicka själv"
          }
        />
      </ul>
      <p className="text-xs text-muted">Status visar vilka nycklar som finns, inte om abonnemangen hos tjänsterna är aktiva.</p>
      {status.sending === "manual" && (
        <p className="text-xs text-muted">
          Utan LinkedIn-koppling fungerar appen manuellt: klistra in inlägg på Leads och skicka själv via knappen
          Kopiera och öppna profil.
        </p>
      )}
      {workspace.lastScanAt && <p className="text-xs text-muted">Senaste sökning: {formatDateTime(workspace.lastScanAt)}</p>}
      {paused && (
        <Notice tone="danger">
          <p>
            <strong>Utskicken pausades {formatDateTime(paused)}.</strong> {workspace.sendingState?.pauseReason}
          </p>
          <form action={resumeSending} className="mt-2">
            <Button type="submit">Återuppta utskick</Button>
          </form>
        </Notice>
      )}
    </div>
  );
}

async function Search() {
  const store = await getStore();
  const workspace = await store.getWorkspace();
  const status = integrationStatus();
  return (
    <SearchForm
      initial={searchSettings(workspace.search).maxResultsPerKeyword}
      max={MAX_RESULTS_LIMIT}
      keywordCount={Math.min(workspace.keywords.length, MAX_KEYWORDS_PER_SCAN)}
      pricePerSearch={APIFY_PRICE_PER_SEARCH}
      pricePerPost={APIFY_PRICE_PER_POST}
      usesApify={status.search === "apify"}
    />
  );
}

async function Sending() {
  const store = await getStore();
  const workspace = await store.getWorkspace();
  return (
    <SendingForm initial={sendingSettings(workspace.sending)} maxInvites={DAILY_LIMITS.invite} maxMessages={DAILY_LIMITS.message} />
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Inställningar" description="Kopplingar, erbjudande, målgrupp och utskickstakt." />
      <div className="space-y-6">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-2 text-base font-semibold">Kopplingar</h2>
          <Suspense fallback={<Loading />}>
            <Connections />
          </Suspense>
        </Card>
        <Card className="p-5 sm:p-6">
          <Suspense fallback={<Loading />}>
            <SettingsForm />
          </Suspense>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="mb-1 text-base font-semibold">Sökning</h2>
          <p className="mb-4 text-sm text-muted">Hur många inlägg som hämtas per sökord när du klickar Sök nu.</p>
          <Suspense fallback={<Loading />}>
            <Search />
          </Suspense>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="mb-1 text-base font-semibold">Utskickstakt</h2>
          <p className="mb-4 text-sm text-muted">
            Låga volymer i jämn takt under arbetstid skyddar ditt LinkedIn-konto. Inget skickas utan att du godkänt det.
          </p>
          <Suspense fallback={<Loading />}>
            <Sending />
          </Suspense>
        </Card>
      </div>
    </>
  );
}
