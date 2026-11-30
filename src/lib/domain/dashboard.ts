import type { Lead, LeadOutcome, OutreachItem } from "../types";
import { dayKey, isPending } from "./outreach";

/**
 * Pure helpers that turn leads and outreach into the numbers shown on the
 * overview dashboard. Days are counted in Europe/Stockholm via `dayKey`.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

/** Noon UTC on a YYYY-MM-DD day key, so day arithmetic never crosses a date line. */
function keyToDate(key: string): Date {
  return new Date(`${key}T12:00:00Z`);
}

function shiftDays(key: string, days: number): string {
  return new Date(keyToDate(key).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** ISO 8601 week number and its year for a day key. */
export function isoWeek(key: string): { year: number; week: number } {
  const d = keyToDate(key);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return { year: d.getUTCFullYear(), week: Math.ceil(((d.getTime() - yearStart) / DAY_MS + 1) / 7) };
}

/** Whole days from `from` to `to` (both day keys). */
export function daysBetween(from: string, to: string): number {
  return Math.round((keyToDate(to).getTime() - keyToDate(from).getTime()) / DAY_MS);
}

export interface Bucket {
  key: string;
  label: string;
  value: number;
}

export interface Series {
  buckets: Bucket[];
  total: number;
  previousTotal: number;
}

export type Granularity = "days" | "weeks" | "months";

function bucketKey(key: string, granularity: Granularity): string {
  if (granularity === "days") return key;
  if (granularity === "months") return key.slice(0, 7);
  const { year, week } = isoWeek(key);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

function bucketLabel(key: string, granularity: Granularity): string {
  if (granularity === "days") return `${Number(key.slice(8, 10))}/${Number(key.slice(5, 7))}`;
  if (granularity === "months") return MONTHS[Number(key.slice(5, 7)) - 1];
  return `v.${Number(key.slice(6))}`;
}

/** The last `count` bucket keys ending with the bucket that holds `today`, oldest first. */
export function bucketKeys(today: string, granularity: Granularity, count: number): string[] {
  const keys: string[] = [];
  if (granularity === "months") {
    const year = Number(today.slice(0, 4));
    const month = Number(today.slice(5, 7)) - 1;
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(year, month - i, 1));
      keys.push(d.toISOString().slice(0, 7));
    }
    return keys;
  }
  const step = granularity === "days" ? 1 : 7;
  for (let i = count - 1; i >= 0; i--) keys.push(bucketKey(shiftDays(today, -i * step), granularity));
  return keys;
}

/**
 * Count day keys into `count` buckets ending today, plus the total of the
 * `count` buckets before that for a "vs last period" comparison.
 */
export function countSeries(dayKeys: string[], today: string, granularity: Granularity, count: number): Series {
  const all = bucketKeys(today, granularity, count * 2);
  const counts = new Map(all.map((k) => [k, 0]));
  for (const key of dayKeys) {
    const b = bucketKey(key, granularity);
    if (counts.has(b)) counts.set(b, (counts.get(b) ?? 0) + 1);
  }
  const previous = all.slice(0, count);
  const current = all.slice(count);
  const buckets = current.map((k) => ({ key: k, label: bucketLabel(k, granularity), value: counts.get(k) ?? 0 }));
  return {
    buckets,
    total: buckets.reduce((sum, b) => sum + b.value, 0),
    previousTotal: previous.reduce((sum, k) => sum + (counts.get(k) ?? 0), 0),
  };
}

/** Percent change, or null when there is nothing to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** "i dag", "i går", "för 3 dagar sedan", "för 2 veckor sedan" ... */
export function relativeDay(days: number): string {
  if (days <= 0) return "i dag";
  if (days === 1) return "i går";
  if (days < 14) return `för ${days} dagar sedan`;
  if (days < 60) return `för ${Math.round(days / 7)} veckor sedan`;
  return `för ${Math.round(days / 30)} månader sedan`;
}

export interface DayActivity {
  leads: number;
  sent: number;
}

export interface LeadPoint {
  outcome: LeadOutcome;
  /** Days since the lead was found. */
  age: number;
}

export interface RecentLead {
  id: string;
  name: string;
  outcome: LeadOutcome;
  fitScore: number;
  imported: boolean;
  foundAt: string;
  ago: string;
}

export interface DashboardData {
  today: string;
  series: Record<Granularity, Series>;
  activity: Record<string, DayActivity>;
  points: LeadPoint[];
  recent: RecentLead[];
  /** Average fit score of scanned leads, null when there are none. */
  averageScore: number | null;
  newLeads: number;
  pending: number;
  sentTotal: number;
  booked: number;
  newThisWeek: number;
  strongThisWeek: number;
}

/**
 * Everything the overview needs. `leads` and `outreach` should already have
 * blocked and removed people filtered out.
 */
export function buildDashboard(leads: Lead[], outreach: OutreachItem[], now: Date, minFitScore: number): DashboardData {
  const today = dayKey(now);
  const leadDays = leads.map((l) => dayKey(new Date(l.foundAt)));

  const activity: Record<string, DayActivity> = {};
  const touch = (key: string) => (activity[key] ??= { leads: 0, sent: 0 });
  for (const key of leadDays) touch(key).leads++;
  for (const item of outreach) if (item.status === "sent" && item.sentAt) touch(dayKey(new Date(item.sentAt))).sent++;

  const scanned = leads.filter((l) => l.source !== "import");
  const lastWeek = leads.filter((l) => daysBetween(dayKey(new Date(l.foundAt)), today) < 7);

  return {
    today,
    series: {
      days: countSeries(leadDays, today, "days", 14),
      weeks: countSeries(leadDays, today, "weeks", 12),
      months: countSeries(leadDays, today, "months", 12),
    },
    activity,
    points: leads.map((l, i) => ({ outcome: l.outcome, age: daysBetween(leadDays[i], today) })),
    recent: [...leads]
      .sort((a, b) => b.foundAt.localeCompare(a.foundAt))
      .slice(0, 4)
      .map((l) => {
        const age = daysBetween(dayKey(new Date(l.foundAt)), today);
        return {
          id: l.id,
          name: l.fullName,
          outcome: l.outcome,
          fitScore: l.fitScore,
          imported: l.source === "import",
          foundAt: l.foundAt,
          ago: relativeDay(age),
        };
      }),
    averageScore: scanned.length ? Math.round(scanned.reduce((s, l) => s + l.fitScore, 0) / scanned.length) : null,
    newLeads: leads.filter((l) => l.outcome === "new").length,
    pending: outreach.filter(isPending).length,
    sentTotal: outreach.filter((i) => i.status === "sent").length,
    booked: leads.filter((l) => l.outcome === "booked" || l.outcome === "converted").length,
    newThisWeek: lastWeek.length,
    strongThisWeek: lastWeek.filter((l) => l.source !== "import" && l.fitScore >= Math.max(85, minFitScore)).length,
  };
}

/** A short plain-Swedish summary of the pipeline for the assistant card. */
export function summarize(data: DashboardData): string {
  const parts: string[] = [];
  if (data.newThisWeek === 0) {
    parts.push("Inga nya leads har hittats den senaste veckan.");
  } else {
    parts.push(
      `Den senaste veckan har ${data.newThisWeek} ${data.newThisWeek === 1 ? "ny lead" : "nya leads"} hittats` +
        (data.strongThisWeek > 0 ? `, varav ${data.strongThisWeek} med mycket hög matchning.` : "."),
    );
  }
  if (data.pending > 0) {
    parts.push(`${data.pending} utkast väntar på att granskas och skickas.`);
  } else {
    parts.push("Inga utkast väntar just nu.");
  }
  if (data.booked > 0) parts.push(`${data.booked} ${data.booked === 1 ? "lead har" : "leads har"} bokat möte eller blivit kund.`);
  if (data.newLeads > 0) parts.push(`Börja med de ${data.newLeads} leads som ännu inte har kontaktats.`);
  return parts.join(" ");
}
