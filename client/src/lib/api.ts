import type {
  AdminOverview,
  AdminRefund,
  AdminUser,
  DashboardData,
  Lead,
  LeadFilters,
  LeadMeta,
  MarketplacePage,
  PipelineItem,
  PlanCatalog,
  Stage,
  SubmitLeadInput,
  Transaction,
  User,
} from "./types";

const TOKEN_KEY = "ij_token";
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.json !== undefined) headers.set("Content-Type", "application/json");

  const res = await fetch(`/api${path}`, {
    ...init,
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  return body as T;
}

const qs = (params: object) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && s.set(k, String(v)));
  const out = s.toString();
  return out ? `?${out}` : "";
};

export const api = {
  // auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("/auth/login", { method: "POST", json: { email, password } }),
  register: (input: { firstName: string; lastName: string; email: string; password: string; role: string; buyBox: User["buyBox"] }) =>
    request<{ token: string; user: User }>("/auth/register", { method: "POST", json: input }),
  me: () => request<{ user: User }>("/auth/me"),
  updateMe: (input: Partial<Pick<User, "firstName" | "lastName" | "buyBox">>) =>
    request<{ user: User }>("/auth/me", { method: "PATCH", json: input }),

  // billing (simulated checkout)
  plans: () => request<PlanCatalog>("/billing/plans"),
  subscribe: (planId: string) => request<{ user: User }>("/billing/subscribe", { method: "POST", json: { planId } }),
  topup: (packId: string) => request<{ user: User }>("/billing/topup", { method: "POST", json: { packId } }),
  transactions: () => request<{ transactions: Transaction[] }>("/billing/transactions"),

  // marketplace
  leadMeta: () => request<LeadMeta>("/leads/meta"),
  leads: (f: LeadFilters) => request<MarketplacePage>(`/leads${qs(f)}`),
  purchase: (id: number) => request<{ purchaseId: number; lead: Lead; jincoins: number }>(`/leads/${id}/purchase`, { method: "POST" }),
  submitLead: (input: SubmitLeadInput) =>
    request<{ id: number; motivationScore: number; motivationLevel: string }>("/leads/submit", { method: "POST", json: input }),
  mySubmissions: () => request<{ submissions: (Lead & { status: string })[] }>("/leads/submissions/mine"),

  // pipeline + dashboard
  pipeline: () => request<{ stages: Stage[]; items: PipelineItem[] }>("/pipeline"),
  updatePipeline: (purchaseId: number, patch: { stage?: Stage; notes?: string }) =>
    request<{ item: PipelineItem }>(`/pipeline/${purchaseId}`, { method: "PATCH", json: patch }),
  requestRefund: (purchaseId: number, reason: string) =>
    request<{ ok: true }>(`/pipeline/${purchaseId}/refund`, { method: "POST", json: { reason } }),
  dashboard: () => request<DashboardData>("/dashboard"),

  // admin
  adminOverview: () => request<AdminOverview>("/admin/overview"),
  adminUsers: () => request<{ users: AdminUser[] }>("/admin/users"),
  adminGrant: (userId: number, amount: number) =>
    request<{ ok: true }>(`/admin/users/${userId}/jincoins`, { method: "POST", json: { amount } }),
  adminSubmissions: () => request<{ submissions: (Lead & { submitter: string | null })[] }>("/admin/submissions"),
  adminReviewSubmission: (id: number, decision: "approve" | "reject") =>
    request<{ ok: true }>(`/admin/submissions/${id}/${decision}`, { method: "POST" }),
  adminRefunds: () => request<{ refunds: AdminRefund[] }>("/admin/refunds"),
  adminReviewRefund: (id: number, decision: "approve" | "reject") =>
    request<{ ok: true }>(`/admin/refunds/${id}/${decision}`, { method: "POST" }),
};
