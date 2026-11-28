export type Role = "investor" | "realtor" | "admin";
export type PlanId = "none" | "payg" | "beginner";

export interface BuyBox {
  states?: string[];
  propertyTypes?: string[];
  maxPrice?: number;
  minMotivation?: number;
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  plan: PlanId;
  jincoins: number;
  buyBox: BuyBox;
  createdAt: string;
}

export type MotivationLevel = "Low" | "Medium" | "High" | "Very High";

export interface Lead {
  id: number;
  city: string;
  county: string;
  state: string;
  zip: string;
  streetPreview: string;
  ownerPreview: string;
  propertyType: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sqft: number | null;
  askingPrice: number;
  estimatedValue: number;
  reason: string;
  timeline: string;
  condition: string;
  occupancy: string;
  listedWithAgent: boolean;
  motivationScore: number;
  motivationLevel: MotivationLevel;
  priceJincoins: number;
  leadType: "exclusive" | "non_exclusive";
  createdAt: string;
  // Only present once purchased
  ownerName?: string;
  phone?: string;
  email?: string | null;
  address?: string;
}

export interface LeadFilters {
  q?: string;
  state?: string;
  propertyType?: string;
  minScore?: number;
  leadType?: "exclusive" | "non_exclusive";
  sort?: "newest" | "score" | "price_low" | "price_high";
  page?: number;
}

export interface MarketplacePage {
  leads: Lead[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LeadMeta {
  propertyTypes: string[];
  reasons: string[];
  timelines: string[];
  conditions: string[];
  occupancies: string[];
  stages: Stage[];
}

export type Stage = "new" | "contacted" | "in_conversation" | "proposal_sent" | "negotiation" | "closed_won" | "closed_lost";

export interface PipelineItem {
  purchaseId: number;
  price: number;
  stage: Stage;
  notes: string;
  purchasedAt: string;
  updatedAt: string;
  refundStatus: "pending" | "approved" | "rejected" | null;
  lead: Lead;
}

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

export interface PlanCatalog {
  plans: Plan[];
  packs: { id: string; jincoins: number; priceUsd: number }[];
}

export interface Transaction {
  id: number;
  kind: "plan" | "topup" | "purchase" | "refund" | "admin_grant";
  jincoins: number;
  amount_usd: number;
  description: string;
  created_at: string;
}

export interface DashboardData {
  stats: { jincoins: number; leadsPurchased: number; spentThisWeek: number; averageMotivation: number; availableLeads: number };
  monthly: { month: string; spent: number }[];
  stages: { stage: Stage; n: number }[];
  byState: { state: string; n: number }[];
  recent: PipelineItem[];
}

export interface SubmitLeadInput {
  ownerName: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  county: string;
  state: string;
  zip: string;
  propertyType: string;
  bedrooms?: number;
  bathrooms?: number;
  sqft?: number;
  askingPrice: number;
  estimatedValue: number;
  reason: string;
  timeline: string;
  condition: string;
  occupancy: string;
  listedWithAgent: boolean;
  leadType: "exclusive" | "non_exclusive";
}

export interface AdminOverview {
  users: number;
  activeSubscribers: number;
  availableLeads: number;
  soldLeads: number;
  pendingSubmissions: number;
  pendingRefunds: number;
  revenueUsd: number;
  topStates: { state: string; n: number }[];
}

export interface AdminUser extends User {
  purchases: number;
}

export interface AdminRefund {
  id: number;
  purchase_id: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  price: number;
  lead_id: number;
  city: string;
  state: string;
  email: string;
  user_name: string;
}
