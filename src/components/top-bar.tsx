import Link from "next/link";
import { Suspense } from "react";
import { isPending } from "@/lib/domain/outreach";
import { getStore } from "@/lib/store";
import { PageTitle } from "./app-nav";
import { BellIcon, SearchIcon } from "./icons";

function initials(name: string): string {
  return (
    name
      .split(/[\s&]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "R"
  );
}

async function AccountArea() {
  const store = await getStore();
  const [workspace, outreach] = await Promise.all([store.getWorkspace(), store.listOutreach()]);
  const pending = outreach.filter(isPending).length;
  let site = "";
  try {
    site = workspace.websiteUrl ? new URL(workspace.websiteUrl).hostname.replace(/^www\./, "") : "";
  } catch {
    site = workspace.websiteUrl;
  }

  return (
    <>
      <Link
        href="/installningar"
        className="hidden items-center gap-3 rounded-full border border-border bg-surface py-1.5 pr-5 pl-1.5 transition-colors hover:border-white/15 lg:flex"
      >
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-accent to-signal-purple text-xs font-semibold text-white"
        >
          {initials(workspace.name)}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block max-w-48 truncate text-sm font-medium">{workspace.name}</span>
          <span className="block max-w-48 truncate text-xs text-muted">{site || "Arbetsyta"}</span>
        </span>
      </Link>
      <Link
        href="/redo-att-skicka"
        aria-label={pending > 0 ? `${pending} utkast väntar på att skickas` : "Redo att skicka"}
        className="relative grid size-12 shrink-0 place-items-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-white/15"
      >
        <BellIcon />
        {pending > 0 && <span className="pulse-dot absolute top-3 right-3.5 size-2 rounded-full bg-signal-red" />}
      </Link>
    </>
  );
}

/** Title, lead search, account and notifications. */
export function TopBar() {
  return (
    <header className="flex items-center gap-3 pb-6">
      <div className="min-w-0 flex-1">
        <PageTitle />
      </div>
      <form action="/leads" method="get" role="search" className="hidden sm:block">
        <label className="flex w-56 items-center gap-2.5 rounded-full border border-border bg-surface px-4 py-3 text-muted transition-colors focus-within:border-accent/60 focus-within:text-foreground lg:w-72">
          <SearchIcon width={18} height={18} />
          <span className="sr-only">Sök bland leads</span>
          <input
            name="q"
            type="search"
            placeholder="Sök leads"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </label>
      </form>
      <Suspense fallback={<span className="size-12 rounded-full border border-border bg-surface" />}>
        <AccountArea />
      </Suspense>
    </header>
  );
}
