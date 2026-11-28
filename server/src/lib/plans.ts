export interface Plan {
  id: "payg" | "beginner";
  name: string;
  priceUsd: number;
  tagline: string;
  jincoins: number;
  states: string[];
  features: string[];
  excluded: string[];
  popular?: boolean;
}

const MAIN_STATES = ["OH", "GA", "FL", "TX", "NC", "CA", "WA"];
const BEGINNER_STATES = ["OH", "GA", "AL", "NY", "FL", "TX", "PA", "NC", "CA", "CO", "MA", "MO", "IN", "NJ", "WI", "WA", "TN"];

export const PLANS: Plan[] = [
  {
    id: "payg",
    name: "Pay As You Go",
    priceUsd: 149,
    tagline: "Marketplace access — billed monthly, cancel anytime.",
    jincoins: 0,
    states: MAIN_STATES,
    features: [
      "Access to the Investor Jinni platform",
      "Exclusive lead marketplace access",
      `Main states only (${MAIN_STATES.join(", ")})`,
      "Mini CRM",
      "Dashboard & reporting",
      "Ability to purchase exclusive leads",
    ],
    excluded: ["No county/city targeting", "No AI access", "No Jincoins included"],
  },
  {
    id: "beginner",
    name: "Beginner",
    priceUsd: 699,
    tagline: "Monthly recurring — designed for beginners & first-time users.",
    jincoins: 450,
    states: BEGINNER_STATES,
    features: [
      "Full platform access",
      "450 Jincoins",
      `${BEGINNER_STATES.length} states (${BEGINNER_STATES.join(", ")})`,
      "Discounts on exclusive leads",
      "60 AI Jincoins (≈10 AI prompts)",
    ],
    excluded: [],
    popular: true,
  },
];

export const JINCOIN_PACKS = [
  { id: "pack-100", jincoins: 100, priceUsd: 99 },
  { id: "pack-250", jincoins: 250, priceUsd: 229 },
  { id: "pack-600", jincoins: 600, priceUsd: 499 },
] as const;

export const findPlan = (id: string) => PLANS.find((p) => p.id === id);
export const findPack = (id: string) => JINCOIN_PACKS.find((p) => p.id === id);
