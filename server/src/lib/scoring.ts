/**
 * Lead qualification: turns seller answers into a 0–100 motivation score
 * and a Jincoin price. Kept pure so it can be unit-tested and reused by
 * the seed script and the "Submit Lead" flow.
 */

export const REASONS = {
  foreclosure: 30,
  divorce: 26,
  probate: 26,
  relocation: 22,
  "tired landlord": 20,
  "financial hardship": 24,
  downsizing: 12,
  "repairs needed": 16,
  other: 6,
} as const;

export const TIMELINES = {
  asap: 25,
  "30 days": 20,
  "60 days": 14,
  "90 days": 9,
  flexible: 3,
} as const;

export const CONDITIONS = {
  distressed: 15,
  "needs work": 11,
  fair: 6,
  good: 3,
  excellent: 1,
} as const;

export const OCCUPANCIES = {
  vacant: 8,
  "owner occupied": 4,
  "tenant occupied": 5,
} as const;

export type Reason = keyof typeof REASONS;
export type Timeline = keyof typeof TIMELINES;
export type Condition = keyof typeof CONDITIONS;
export type Occupancy = keyof typeof OCCUPANCIES;

export interface ScoringInput {
  reason: Reason;
  timeline: Timeline;
  condition: Condition;
  occupancy: Occupancy;
  askingPrice: number;
  estimatedValue: number;
  listedWithAgent: boolean;
}

export function motivationScore(input: ScoringInput): number {
  let score =
    REASONS[input.reason] +
    TIMELINES[input.timeline] +
    CONDITIONS[input.condition] +
    OCCUPANCIES[input.occupancy];

  // Discount to market value is the strongest buying signal.
  if (input.estimatedValue > 0) {
    const discount = (input.estimatedValue - input.askingPrice) / input.estimatedValue;
    score += Math.max(-10, Math.min(22, Math.round(discount * 80)));
  }
  if (input.listedWithAgent) score -= 12;

  return Math.max(0, Math.min(100, score));
}

export type MotivationLevel = "Low" | "Medium" | "High" | "Very High";

export function motivationLevel(score: number): MotivationLevel {
  if (score >= 80) return "Very High";
  if (score >= 60) return "High";
  if (score >= 40) return "Medium";
  return "Low";
}

/** Exclusive leads cost more; hotter leads cost more. */
export function priceInJincoins(score: number, leadType: "exclusive" | "non_exclusive"): number {
  const base = 10 + Math.round(score * 0.3);
  return leadType === "exclusive" ? base : Math.max(5, Math.round(base * 0.4));
}
