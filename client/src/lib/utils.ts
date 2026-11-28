import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Stage } from "./types";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (n: number) => usd.format(n);
export const compactMoney = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `$${Math.round(n / 1000)}K` : `$${n}`;

export const titleCase = (s: string) => s.replace(/(^|\s|_)\w/g, (m) => m.toUpperCase()).replace(/_/g, " ");

export function timeAgo(iso: string) {
  const then = Date.parse(iso.includes("T") ? iso : iso.replace(" ", "T") + "Z");
  const s = Math.max(1, Math.round((Date.now() - then) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d}d ago` : new Date(then).toLocaleDateString();
}

export const STAGE_LABEL: Record<Stage, string> = {
  new: "New leads",
  contacted: "Contacted",
  in_conversation: "In conversation",
  proposal_sent: "Proposal sent",
  negotiation: "Negotiation",
  closed_won: "Closed won",
  closed_lost: "Closed lost",
};

export const STAGE_COLOR: Record<Stage, string> = {
  new: "bg-primary",
  contacted: "bg-sky-400",
  in_conversation: "bg-cyan-400",
  proposal_sent: "bg-amber-400",
  negotiation: "bg-orange-400",
  closed_won: "bg-emerald-400",
  closed_lost: "bg-rose-400",
};

export function scoreTone(score: number) {
  if (score >= 80) return { text: "text-emerald-300", bar: "bg-emerald-400", ring: "ring-emerald-400/30", bg: "bg-emerald-400/10" };
  if (score >= 60) return { text: "text-primary-glow", bar: "bg-primary", ring: "ring-primary/30", bg: "bg-primary/10" };
  if (score >= 40) return { text: "text-amber-300", bar: "bg-amber-400", ring: "ring-amber-400/30", bg: "bg-amber-400/10" };
  return { text: "text-muted-foreground", bar: "bg-muted-foreground", ring: "ring-border", bg: "bg-muted" };
}

export const US_STATES = [
  "AL", "AZ", "CA", "CO", "FL", "GA", "IN", "MA", "MO", "NC", "NJ", "NY", "OH", "PA", "TN", "TX", "WA", "WI",
];
