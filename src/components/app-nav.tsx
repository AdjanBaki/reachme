"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentType, type SVGProps } from "react";
import { BlockIcon, CardIcon, HelpIcon, HomeIcon, ListIcon, SendIcon, SettingsIcon } from "./icons";
import { cx } from "./ui";

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const navItems: NavItem[] = [
  { href: "/oversikt", label: "Översikt", icon: HomeIcon },
  { href: "/leads", label: "Leads", icon: ListIcon },
  { href: "/redo-att-skicka", label: "Redo att skicka", icon: SendIcon },
  { href: "/sparrlista", label: "Spärrlista", icon: BlockIcon },
  { href: "/abonnemang", label: "Abonnemang", icon: CardIcon },
  { href: "/installningar", label: "Inställningar", icon: SettingsIcon },
];

const helpItem: NavItem = { href: "/kom-igang", label: "Kom igång", icon: HelpIcon };

const titles: [string, string][] = [
  ...navItems.map((i): [string, string] => [i.href, i.label]),
  ["/abonnemang/demo", "Kassa"],
  ["/kom-igang", "Kom igång"],
];

function isActive(pathname: string | null, href: string): boolean {
  return pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
}

/** Page title for the top bar, from the current path. */
export function titleFor(pathname: string | null): string {
  if (!pathname) return "";
  if (/^\/leads\/[^/]+$/.test(pathname)) return "Lead";
  const match = titles.filter(([href]) => isActive(pathname, href)).sort((a, b) => b[0].length - a[0].length)[0];
  return match?.[1] ?? "ReachMe";
}

type Orientation = "vertical" | "horizontal";

function RailLink({ item, active, orientation }: { item: NavItem; active: boolean; orientation: Orientation }) {
  const Icon = item.icon;
  if (orientation === "horizontal") {
    return (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cx(
          "flex items-center gap-2 rounded-full px-3.5 py-2 text-sm whitespace-nowrap transition-colors",
          active ? "bg-foreground font-medium text-background" : "text-muted hover:bg-white/5 hover:text-foreground",
        )}
      >
        <Icon width={16} height={16} />
        {item.label}
      </Link>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={item.label}
      className={cx(
        "group relative grid size-12 place-items-center rounded-2xl transition-all duration-300",
        active
          ? "bg-foreground text-background shadow-[0_10px_30px_-10px_rgb(255_255_255/0.45)]"
          : "text-muted hover:bg-white/[0.06] hover:text-foreground",
      )}
    >
      <Icon />
      {/* Label shown on hover, so the icons are never a guessing game. */}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-full z-30 ml-3 -translate-x-1 rounded-full border border-border bg-surface-2 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-foreground opacity-0 shadow-xl transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
      >
        {item.label}
      </span>
    </Link>
  );
}

function NavList({ orientation, pathname }: { orientation: Orientation; pathname: string | null }) {
  if (orientation === "horizontal") {
    return (
      <ul className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[...navItems, helpItem].map((item) => (
          <li key={item.href} className="shrink-0">
            <RailLink item={item} active={isActive(pathname, item.href)} orientation="horizontal" />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="flex flex-1 flex-col items-center">
      <ul className="flex flex-1 flex-col items-center justify-center gap-3">
        {navItems.map((item) => (
          <li key={item.href}>
            <RailLink item={item} active={isActive(pathname, item.href)} orientation="vertical" />
          </li>
        ))}
      </ul>
      <RailLink item={helpItem} active={isActive(pathname, helpItem.href)} orientation="vertical" />
    </div>
  );
}

function ActiveNavList({ orientation }: { orientation: Orientation }) {
  const pathname = usePathname();
  return <NavList orientation={orientation} pathname={pathname} />;
}

/**
 * Main navigation: an icon rail on wide screens, a scrollable row of pills on phones.
 * The pathname is unknown while prerendering dynamic routes, so the links render
 * without highlighting until it resolves.
 */
export function AppNav({ orientation }: { orientation: Orientation }) {
  return (
    <nav aria-label="Huvudmeny" className={orientation === "vertical" ? "flex flex-1 flex-col" : undefined}>
      <Suspense fallback={<NavList orientation={orientation} pathname={null} />}>
        <ActiveNavList orientation={orientation} />
      </Suspense>
    </nav>
  );
}

function ActiveTitle() {
  return <>{titleFor(usePathname())}</>;
}

/** The big page title in the top bar. */
export function PageTitle() {
  return (
    <p className="truncate text-2xl font-medium tracking-tight text-foreground md:text-[2rem]" aria-hidden>
      <Suspense fallback={null}>
        <ActiveTitle />
      </Suspense>
    </p>
  );
}

