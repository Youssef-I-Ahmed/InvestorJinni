import { Router } from "express";
import { z } from "zod";
import { inTransaction, type DB } from "../db/database.js";
import { HttpError, handle, parse, requireAuth } from "../lib/http.js";
import { findPlan } from "../lib/plans.js";
import {
  CONDITIONS,
  OCCUPANCIES,
  REASONS,
  TIMELINES,
  motivationLevel,
  motivationScore,
  priceInJincoins,
  type Condition,
  type Occupancy,
  type Reason,
  type Timeline,
} from "../lib/scoring.js";
import { getUser } from "./auth.js";

export interface LeadRow {
  id: number;
  owner_name: string;
  phone: string;
  email: string | null;
  address: string;
  city: string;
  county: string;
  state: string;
  zip: string;
  property_type: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sqft: number | null;
  asking_price: number;
  estimated_value: number;
  reason: string;
  timeline: string;
  condition: string;
  occupancy: string;
  listed_with_agent: number;
  motivation_score: number;
  price_jincoins: number;
  lead_type: "exclusive" | "non_exclusive";
  status: string;
  submitted_by: number | null;
  created_at: string;
}

export const PROPERTY_TYPES = ["Single Family", "Multi Family", "Condo", "Townhouse", "Mobile Home", "Land", "Commercial"];
export const STAGES = ["new", "contacted", "in_conversation", "proposal_sent", "negotiation", "closed_won", "closed_lost"] as const;

const mask = (s: string, keep = 2) => s.slice(0, keep) + "•".repeat(Math.max(3, s.length - keep));

/** Marketplace view: contact details stay hidden until the lead is purchased. */
export function marketplaceLead(l: LeadRow) {
  return {
    id: l.id,
    city: l.city,
    county: l.county,
    state: l.state,
    zip: l.zip,
    // Never derive the preview from the raw address: only the street suffix survives.
    streetPreview: `•••• •••• ${/\b(St|Ave|Dr|Ln|Ct|Rd|Blvd|Way|Pl)\.?$/i.exec(l.address)?.[1] ?? ""}`.trim(),
    ownerPreview: mask(l.owner_name.split(" ")[0] ?? "Owner"),
    propertyType: l.property_type,
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    sqft: l.sqft,
    askingPrice: l.asking_price,
    estimatedValue: l.estimated_value,
    reason: l.reason,
    timeline: l.timeline,
    condition: l.condition,
    occupancy: l.occupancy,
    listedWithAgent: !!l.listed_with_agent,
    motivationScore: l.motivation_score,
    motivationLevel: motivationLevel(l.motivation_score),
    priceJincoins: l.price_jincoins,
    leadType: l.lead_type,
    createdAt: l.created_at,
  };
}

export function fullLead(l: LeadRow) {
  return { ...marketplaceLead(l), ownerName: l.owner_name, phone: l.phone, email: l.email, address: l.address };
}

const listSchema = z.object({
  q: z.string().trim().max(60).optional(),
  state: z.string().length(2).optional(),
  propertyType: z.string().optional(),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  leadType: z.enum(["exclusive", "non_exclusive"]).optional(),
  sort: z.enum(["newest", "score", "price_low", "price_high"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
});

const ORDER: Record<string, string> = {
  newest: "created_at DESC, id DESC",
  score: "motivation_score DESC, id DESC",
  price_low: "price_jincoins ASC, id DESC",
  price_high: "price_jincoins DESC, id DESC",
};

const submitSchema = z.object({
  ownerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().optional().or(z.literal("")),
  address: z.string().trim().min(4).max(120),
  city: z.string().trim().min(2).max(60),
  county: z.string().trim().min(2).max(60),
  state: z.string().trim().length(2).transform((s) => s.toUpperCase()),
  zip: z.string().trim().regex(/^\d{5}$/, "ZIP must be 5 digits"),
  propertyType: z.enum(PROPERTY_TYPES as [string, ...string[]]),
  bedrooms: z.number().int().min(0).max(20).optional(),
  bathrooms: z.number().min(0).max(20).optional(),
  sqft: z.number().int().min(0).max(100000).optional(),
  askingPrice: z.number().int().positive(),
  estimatedValue: z.number().int().positive(),
  reason: z.enum(Object.keys(REASONS) as [Reason, ...Reason[]]),
  timeline: z.enum(Object.keys(TIMELINES) as [Timeline, ...Timeline[]]),
  condition: z.enum(Object.keys(CONDITIONS) as [Condition, ...Condition[]]),
  occupancy: z.enum(Object.keys(OCCUPANCIES) as [Occupancy, ...Occupancy[]]),
  listedWithAgent: z.boolean().default(false),
  leadType: z.enum(["exclusive", "non_exclusive"]).default("exclusive"),
});

export function leadRoutes(db: DB) {
  const r = Router();
  r.use(requireAuth);

  r.get("/meta", (_req, res) =>
    res.json({
      propertyTypes: PROPERTY_TYPES,
      reasons: Object.keys(REASONS),
      timelines: Object.keys(TIMELINES),
      conditions: Object.keys(CONDITIONS),
      occupancies: Object.keys(OCCUPANCIES),
      stages: STAGES,
    }),
  );

  // ---- Marketplace ---------------------------------------------------------
  r.get(
    "/",
    handle((req, res) => {
      const f = parse(listSchema, req.query);
      const where = ["status = 'available'"];
      const args: (string | number)[] = [];
      if (f.state) (where.push("state = ?"), args.push(f.state.toUpperCase()));
      if (f.propertyType) (where.push("property_type = ?"), args.push(f.propertyType));
      if (f.minScore !== undefined) (where.push("motivation_score >= ?"), args.push(f.minScore));
      if (f.leadType) (where.push("lead_type = ?"), args.push(f.leadType));
      if (f.q) {
        where.push("(city LIKE ? OR county LIKE ? OR zip LIKE ?)");
        const like = `%${f.q}%`;
        args.push(like, like, like);
      }
      // Leads bought by this user (non-exclusive) shouldn't show again.
      where.push("id NOT IN (SELECT lead_id FROM purchases WHERE user_id = ?)");
      args.push(req.user!.id);

      const pageSize = 12;
      const sql = `FROM leads WHERE ${where.join(" AND ")}`;
      const total = (db.prepare(`SELECT COUNT(*) AS n ${sql}`).get(...args) as { n: number }).n;
      const rows = db
        .prepare(`SELECT * ${sql} ORDER BY ${ORDER[f.sort]} LIMIT ? OFFSET ?`)
        .all(...args, pageSize, (f.page - 1) * pageSize) as unknown as LeadRow[];
      res.json({ leads: rows.map(marketplaceLead), total, page: f.page, pageSize });
    }),
  );

  r.post(
    "/:id/purchase",
    handle((req, res) => {
      const leadId = Number(req.params.id);
      const userId = req.user!.id;

      const result = inTransaction(db, () => {
        const user = getUser(db, userId)!;
        if (user.plan === "none") throw new HttpError(402, "Choose a plan to unlock leads");
        const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId) as LeadRow | undefined;
        if (!lead || lead.status !== "available") throw new HttpError(409, "This lead is no longer available");
        const plan = findPlan(user.plan)!;
        if (!plan.states.includes(lead.state)) {
          throw new HttpError(403, `Your ${plan.name} plan doesn't include ${lead.state}`);
        }
        const owned = db.prepare("SELECT 1 FROM purchases WHERE lead_id = ? AND user_id = ?").get(leadId, userId);
        if (owned) throw new HttpError(409, "You already own this lead");
        if (user.jincoins < lead.price_jincoins) throw new HttpError(402, "Not enough Jincoins — top up to continue");

        db.prepare("UPDATE users SET jincoins = jincoins - ? WHERE id = ?").run(lead.price_jincoins, userId);
        // Exclusive leads leave the marketplace for everyone else.
        if (lead.lead_type === "exclusive") db.prepare("UPDATE leads SET status = 'sold' WHERE id = ?").run(leadId);
        const info = db
          .prepare("INSERT INTO purchases (lead_id, user_id, price) VALUES (?, ?, ?)")
          .run(leadId, userId, lead.price_jincoins);
        db.prepare(
          "INSERT INTO transactions (user_id, kind, jincoins, description) VALUES (?, 'purchase', ?, ?)",
        ).run(userId, -lead.price_jincoins, `Lead #${leadId} — ${lead.city}, ${lead.state}`);
        return { purchaseId: Number(info.lastInsertRowid), lead };
      });

      const balance = getUser(db, userId)!.jincoins;
      res.status(201).json({ purchaseId: result.purchaseId, lead: fullLead(result.lead), jincoins: balance });
    }),
  );

  // ---- Submit lead (goes to admin review) ---------------------------------
  r.post(
    "/submit",
    handle((req, res) => {
      const b = parse(submitSchema, req.body);
      const score = motivationScore({
        reason: b.reason,
        timeline: b.timeline,
        condition: b.condition,
        occupancy: b.occupancy,
        askingPrice: b.askingPrice,
        estimatedValue: b.estimatedValue,
        listedWithAgent: b.listedWithAgent,
      });
      const info = db
        .prepare(
          `INSERT INTO leads (owner_name, phone, email, address, city, county, state, zip, property_type,
             bedrooms, bathrooms, sqft, asking_price, estimated_value, reason, timeline, condition, occupancy,
             listed_with_agent, motivation_score, price_jincoins, lead_type, status, submitted_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending', ?)`,
        )
        .run(
          b.ownerName, b.phone, b.email || null, b.address, b.city, b.county, b.state, b.zip, b.propertyType,
          b.bedrooms ?? null, b.bathrooms ?? null, b.sqft ?? null, b.askingPrice, b.estimatedValue, b.reason,
          b.timeline, b.condition, b.occupancy, b.listedWithAgent ? 1 : 0, score,
          priceInJincoins(score, b.leadType), b.leadType, req.user!.id,
        );
      res.status(201).json({ id: Number(info.lastInsertRowid), motivationScore: score, motivationLevel: motivationLevel(score) });
    }),
  );

  r.get(
    "/submissions/mine",
    handle((req, res) => {
      const rows = db
        .prepare("SELECT * FROM leads WHERE submitted_by = ? ORDER BY id DESC")
        .all(req.user!.id) as unknown as LeadRow[];
      res.json({ submissions: rows.map((l) => ({ ...fullLead(l), status: l.status })) });
    }),
  );

  return r;
}
