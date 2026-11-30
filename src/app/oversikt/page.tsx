import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityCalendar } from "@/components/dashboard/activity-calendar";
import { CountUp } from "@/components/dashboard/count-up";
import { LeadsChart } from "@/components/dashboard/leads-chart";
import { outcomeColor } from "@/components/dashboard/outcome-colors";
import { PipelineDonut } from "@/components/dashboard/pipeline-donut";
import { ArrowUpRightIcon, ExpandIcon, PlusIcon, SearchIcon, SparkleIcon } from "@/components/icons";
import { PageHeader, cx } from "@/components/ui";
import { buildDashboard, summarize, type DashboardData } from "@/lib/domain/dashboard";
import { isBlocked, isSuppressed, visibleLeads } from "@/lib/domain/filters";
import { outcomeLabel } from "@/lib/labels";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Översikt" };

const shortDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short" });

function AssistantCard({ data }: { data: DashboardData }) {
  return (
    <section className="panel animate-rise flex flex-col rounded-[2rem] p-6" style={{ animationDelay: "160ms" }} aria-labelledby="ai-title">
      <div className="flex items-start justify-between gap-3">
        <h2 id="ai-title" className="flex items-center gap-2.5 text-xl font-medium">
          <SparkleIcon width={22} height={22} className="text-accent" />
          <span className="shimmer-text">Hur kan jag hjälpa dig?</span>
        </h2>
        <Link
          href="/leads"
          aria-label="Öppna alla leads"
          className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background/60 text-muted transition-colors hover:text-foreground"
        >
          <ExpandIcon width={16} height={16} />
        </Link>
      </div>

      <h3 className="mt-5 text-sm font-medium">AI-sammanfattning</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {summarize(data)}{" "}
        <Link href="/leads" className="text-accent hover:underline">
          Visa leads
        </Link>
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link href="/leads?utfall=new" className="rounded-3xl border border-border bg-background/50 p-4 transition-colors hover:border-white/15">
          <p className="text-sm text-muted">Nya leads</p>
          <p className="mt-3 flex items-center gap-2 text-3xl font-medium">
            <CountUp value={data.newLeads} />
            <span className="rounded-md bg-signal-orange px-1.5 py-0.5 text-[11px] font-semibold text-black">Att kontakta</span>
          </p>
        </Link>
        <Link href="/redo-att-skicka" className="rounded-3xl border border-border bg-background/50 p-4 transition-colors hover:border-white/15">
          <p className="text-sm text-muted">Redo att skicka</p>
          <p className="mt-3 flex items-center gap-2 text-3xl font-medium">
            <CountUp value={data.pending} />
            <span className="rounded-md bg-signal-green px-1.5 py-0.5 text-[11px] font-semibold text-black">Utkast</span>
          </p>
        </Link>
      </div>

      <form action="/leads" method="get" role="search" className="mt-auto pt-5">
        <label className="flex items-center gap-3 rounded-full border border-border bg-background/60 py-1.5 pr-1.5 pl-5 transition-colors focus-within:border-accent/60">
          <span className="sr-only">Sök bland dina leads</span>
          <input
            name="q"
            type="search"
            placeholder="Sök på namn, företag eller ord…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm placeholder:text-muted focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Sök"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105"
          >
            <SearchIcon width={17} height={17} />
          </button>
        </label>
      </form>
    </section>
  );
}

const TICKS = 44;

function RecentLeadsCard({ data }: { data: DashboardData }) {
  const score = data.averageScore ?? 0;
  const filled = Math.round((score / 100) * TICKS);
  return (
    <section className="panel animate-rise flex flex-col rounded-[2rem] p-6" style={{ animationDelay: "280ms" }} aria-labelledby="recent-title">
      <div className="flex items-center justify-between">
        <h2 id="recent-title" className="text-xl font-medium">
          Senaste leads
        </h2>
        <Link
          href="/leads"
          aria-label="Hitta fler leads"
          className="grid size-10 place-items-center rounded-full border border-border bg-background/60 text-muted transition-colors hover:text-foreground"
        >
          <PlusIcon width={18} height={18} />
        </Link>
      </div>

      <div className="mt-5 flex items-center gap-4 rounded-full border border-border bg-background/50 py-3 pr-5 pl-5">
        <span className="shrink-0 text-sm text-muted">Matchning</span>
        <div className="animate-fill-x flex h-6 flex-1 items-stretch justify-between" aria-hidden>
          {Array.from({ length: TICKS }, (_, i) => (
            <span
              key={i}
              className={cx("w-[2px] rounded-full", i < filled ? "bg-signal-yellow" : "bg-white/15")}
              style={i < filled ? { opacity: 0.55 + (i / TICKS) * 0.45 } : undefined}
            />
          ))}
        </div>
        <span className="text-sm font-medium tabular-nums" aria-label={`Snittmatchning ${data.averageScore ?? "saknas"}`}>
          {data.averageScore ?? "–"}
        </span>
      </div>

      {data.recent.length === 0 ? (
        <p className="hatch mt-5 flex-1 rounded-3xl border border-dashed border-border p-6 text-center text-sm text-muted">
          Inga leads än. Nya leads dyker upp efter nästa sökning.
        </p>
      ) : (
        <ul className="mt-3 flex-1 divide-y divide-border">
          {data.recent.map((r) => (
            <li key={r.id}>
              <Link
                href={`/leads/${r.id}`}
                className="-mx-2 grid grid-cols-[5.5rem_minmax(0,1fr)_auto] sm:grid-cols-[6.5rem_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-2 py-3.5 transition-colors hover:bg-white/[0.03]"
              >
                <span className="leading-tight">
                  <span className="block text-sm">{shortDate.format(new Date(r.foundAt))}</span>
                  <span className="block truncate text-xs text-muted">{r.ago}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs whitespace-nowrap max-sm:hidden">
                  <span aria-hidden className="size-1.5 rounded-full" style={{ background: outcomeColor[r.outcome] }} />
                  {outcomeLabel[r.outcome]}
                </span>
                <span className="truncate text-sm">{r.name}</span>
                <span className="text-sm font-medium tabular-nums">{r.imported ? "Import" : `${r.fitScore} %`}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link href="/leads" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-accent">
        Visa alla leads <ArrowUpRightIcon width={16} height={16} />
      </Link>
    </section>
  );
}

async function Dashboard() {
  const store = await getStore();
  const [workspace, leads, outreach, blockList, removals] = await Promise.all([
    store.getWorkspace(),
    store.listLeads(),
    store.listOutreach(),
    store.listBlockList(),
    store.listRemovalRequests(),
  ]);
  const shown = visibleLeads(leads, { minFitScore: workspace.minFitScore }, blockList, removals);
  const shownIds = new Set(shown.map((l) => l.id));
  const leadById = new Map(leads.map((l) => [l.id, l]));
  const allowedOutreach = outreach.filter((item) => {
    const lead = leadById.get(item.leadId);
    return lead && !isBlocked(lead, blockList) && !isSuppressed(lead.profileUrl, removals);
  });
  const data = buildDashboard(
    leads.filter((l) => shownIds.has(l.id)),
    allowedOutreach,
    new Date(),
    workspace.minFitScore,
  );

  return (
    <div className="dashboard space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <LeadsChart series={data.series} />
        <ActivityCalendar activity={data.activity} today={data.today} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <AssistantCard data={data} />
        <PipelineDonut points={data.points} />
        <RecentLeadsCard data={data} />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="dashboard space-y-5" aria-busy="true" aria-label="Laddar översikten">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="panel h-[460px] animate-pulse rounded-[2rem]" />
        <div className="panel h-[460px] animate-pulse rounded-[2rem]" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel h-[420px] animate-pulse rounded-[2rem]" />
        ))}
      </div>
    </div>
  );
}

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Översikt" />
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
