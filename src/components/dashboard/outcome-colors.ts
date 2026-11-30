import type { LeadOutcome } from "@/lib/types";

/** One signal color per lead outcome, shared by the donut and the lead list. */
export const outcomeColor: Record<LeadOutcome, string> = {
  new: "#5b9cff",
  responded: "#f2c94c",
  interested: "#b39dff",
  booked: "#3ccf7a",
  converted: "#2dd4bf",
  follow_up_later: "#ff8a3d",
  not_a_fit: "#52525b",
};
