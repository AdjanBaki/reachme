import type { ComponentProps, ReactNode } from "react";

/** Small shared building blocks so pages look consistent. */

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-accent to-accent-strong text-accent-foreground shadow-[0_8px_24px_-8px_rgb(91_156_255/0.7)] hover:brightness-110",
  secondary: "border border-border bg-surface-2 text-foreground hover:border-white/15 hover:bg-surface-3",
  ghost: "text-muted hover:bg-white/5 hover:text-foreground",
  danger: "border border-signal-red/40 text-signal-red hover:bg-signal-red/10",
};

export function buttonClass(variant: ButtonVariant = "secondary", className?: string): string {
  return cx(buttonBase, buttonVariants[variant], className);
}

export function Button({
  variant = "secondary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export const inputClass =
  "w-full rounded-2xl border border-border bg-surface-2 px-4 py-2.5 text-sm text-foreground placeholder:text-muted transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/20";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("panel animate-rise rounded-3xl p-5", className)} {...props} />;
}

/**
 * The visible page title lives in the top bar, so the heading here is for
 * screen readers; the description and actions are shown.
 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  if (!description && !actions) return <h1 className="sr-only">{title}</h1>;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="sr-only">{title}</h1>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

type BadgeTone = "neutral" | "accent" | "warning" | "danger" | "success";

const badgeTones: Record<BadgeTone, { pill: string; dot: string }> = {
  neutral: { pill: "bg-white/[0.06] text-foreground/80", dot: "bg-muted" },
  accent: { pill: "bg-accent-soft text-accent", dot: "bg-accent" },
  warning: { pill: "bg-signal-orange/12 text-signal-orange", dot: "bg-signal-orange" },
  danger: { pill: "bg-signal-red/12 text-signal-red", dot: "bg-signal-red" },
  success: { pill: "bg-signal-green/12 text-signal-green", dot: "bg-signal-green" },
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        badgeTones[tone].pill,
      )}
    >
      <span aria-hidden className={cx("size-1.5 rounded-full", badgeTones[tone].dot)} />
      {children}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const tone: BadgeTone = score >= 85 ? "success" : score >= 70 ? "accent" : "neutral";
  return <Badge tone={tone}>{score} %</Badge>;
}

export function Notice({ tone = "neutral", children }: { tone?: "neutral" | "warning" | "danger" | "success"; children: ReactNode }) {
  const tones = {
    neutral: "border-border bg-surface-2",
    warning: "border-signal-orange/30 bg-signal-orange/8 text-orange-100",
    danger: "border-signal-red/30 bg-signal-red/8 text-red-100",
    success: "border-signal-green/30 bg-signal-green/8 text-emerald-100",
  };
  return <div className={cx("rounded-2xl border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}

export function Loading({ label = "Laddar…" }: { label?: string }) {
  return (
    <p className="flex items-center gap-2 py-8 text-sm text-muted">
      <span aria-hidden className="pulse-dot relative size-2 rounded-full bg-accent" />
      {label}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="hatch rounded-3xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted">{children}</p>
  );
}
