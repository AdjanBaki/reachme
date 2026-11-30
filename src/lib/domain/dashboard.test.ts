import { describe, expect, it } from "vitest";
import type { Lead, OutreachItem } from "../types";
import { bucketKeys, buildDashboard, countSeries, daysBetween, isoWeek, percentChange, relativeDay, summarize } from "./dashboard";

function lead(id: string, foundAt: string, patch: Partial<Lead> = {}): Lead {
  return {
    id,
    workspaceId: "w",
    fullName: `Person ${id}`,
    headline: "",
    company: "",
    location: "",
    profileUrl: `https://linkedin.com/in/${id}`,
    fitScore: 80,
    fitReason: "",
    outcome: "new",
    foundAt,
    ...patch,
  };
}

describe("isoWeek", () => {
  it("handles weeks that cross a year", () => {
    expect(isoWeek("2026-01-01")).toEqual({ year: 2026, week: 1 });
    expect(isoWeek("2027-01-01")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2026-11-30")).toEqual({ year: 2026, week: 49 });
  });
});

describe("bucketKeys", () => {
  it("lists days, weeks and months ending today", () => {
    expect(bucketKeys("2026-11-30", "days", 3)).toEqual(["2026-11-28", "2026-11-29", "2026-11-30"]);
    expect(bucketKeys("2026-11-30", "weeks", 2)).toEqual(["2026-W48", "2026-W49"]);
    expect(bucketKeys("2026-01-15", "months", 3)).toEqual(["2025-11", "2025-12", "2026-01"]);
  });
});

describe("countSeries", () => {
  it("counts the current range and the range before it", () => {
    const s = countSeries(["2026-11-30", "2026-11-30", "2026-11-29", "2026-11-27", "2026-01-01"], "2026-11-30", "days", 3);
    expect(s.buckets.map((b) => b.value)).toEqual([0, 1, 2]);
    expect(s.buckets[2].label).toBe("30/11");
    expect(s.total).toBe(3);
    expect(s.previousTotal).toBe(1);
  });
});

describe("helpers", () => {
  it("compares periods", () => {
    expect(percentChange(12, 10)).toBe(20);
    expect(percentChange(5, 0)).toBeNull();
  });
  it("describes ages in Swedish", () => {
    expect(relativeDay(0)).toBe("i dag");
    expect(relativeDay(1)).toBe("i går");
    expect(relativeDay(3)).toBe("för 3 dagar sedan");
    expect(relativeDay(21)).toBe("för 3 veckor sedan");
  });
  it("counts days between keys", () => {
    expect(daysBetween("2026-10-30", "2026-11-02")).toBe(3);
  });
});

describe("buildDashboard", () => {
  const now = new Date("2026-11-30T10:00:00Z");
  const leads = [
    lead("a", "2026-11-30T08:00:00Z", { fitScore: 92 }),
    lead("b", "2026-11-28T08:00:00Z", { outcome: "booked", fitScore: 70 }),
    lead("c", "2026-10-01T08:00:00Z", { source: "import", fitScore: 0 }),
  ];
  const outreach: OutreachItem[] = [
    { id: "o1", leadId: "a", kind: "invite", body: "", status: "ready", createdAt: "2026-11-30T09:00:00Z" },
    { id: "o2", leadId: "b", kind: "message", body: "", status: "sent", createdAt: "2026-11-28T09:00:00Z", sentAt: "2026-11-29T09:00:00Z" },
  ];
  const data = buildDashboard(leads, outreach, now, 70);

  it("summarizes the pipeline", () => {
    expect(data.today).toBe("2026-11-30");
    expect(data.newLeads).toBe(2);
    expect(data.pending).toBe(1);
    expect(data.sentTotal).toBe(1);
    expect(data.booked).toBe(1);
    expect(data.newThisWeek).toBe(2);
    expect(data.strongThisWeek).toBe(1);
    expect(data.averageScore).toBe(81);
    expect(data.activity["2026-11-29"]).toEqual({ leads: 0, sent: 1 });
    expect(data.recent.map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(data.recent[1].ago).toBe("för 2 dagar sedan");
    expect(data.series.days.total).toBe(2);
  });

  it("writes a plain summary", () => {
    expect(summarize(data)).toContain("2 nya leads");
    expect(summarize(data)).toContain("1 utkast väntar");
  });
});
