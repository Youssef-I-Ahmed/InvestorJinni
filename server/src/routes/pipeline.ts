import { Router } from "express";
import { z } from "zod";
import type { DB } from "../db/database.js";
import { HttpError, handle, parse, requireAuth } from "../lib/http.js";
import { STAGES, fullLead, type LeadRow } from "./leads.js";

interface PurchaseJoin extends LeadRow {
  purchase_id: number;
  price: number;
  stage: string;
  notes: string;
  purchased_at: string;
  updated_at: string;
  refund_status: string | null;
}

const PURCHASE_SELECT = `
  SELECT l.*, p.id AS purchase_id, p.price, p.stage, p.notes, p.created_at AS purchased_at, p.updated_at,
         r.status AS refund_status
  FROM purchases p
  JOIN leads l ON l.id = p.lead_id
  LEFT JOIN refunds r ON r.purchase_id = p.id`;

const toPurchase = (row: PurchaseJoin) => ({
  purchaseId: row.purchase_id,
  price: row.price,
  stage: row.stage,
  notes: row.notes,
  purchasedAt: row.purchased_at,
  updatedAt: row.updated_at,
  refundStatus: row.refund_status,
  lead: fullLead(row),
});

export function pipelineRoutes(db: DB) {
  const r = Router();
  r.use(requireAuth);

  r.get(
    "/",
    handle((req, res) => {
      const rows = db
        .prepare(`${PURCHASE_SELECT} WHERE p.user_id = ? ORDER BY p.updated_at DESC, p.id DESC`)
        .all(req.user!.id) as unknown as PurchaseJoin[];
      res.json({ stages: STAGES, items: rows.map(toPurchase) });
    }),
  );

  r.patch(
    "/:purchaseId",
    handle((req, res) => {
      const body = parse(
        z.object({ stage: z.enum(STAGES).optional(), notes: z.string().max(4000).optional() }),
        req.body,
      );
      const id = Number(req.params.purchaseId);
      const own = db.prepare("SELECT * FROM purchases WHERE id = ? AND user_id = ?").get(id, req.user!.id) as
        | { stage: string; notes: string }
        | undefined;
      if (!own) throw new HttpError(404, "Lead not found in your pipeline");
      db.prepare("UPDATE purchases SET stage = ?, notes = ?, updated_at = datetime('now') WHERE id = ?").run(
        body.stage ?? own.stage,
        body.notes ?? own.notes,
        id,
      );
      const row = db.prepare(`${PURCHASE_SELECT} WHERE p.id = ?`).get(id) as unknown as PurchaseJoin;
      res.json({ item: toPurchase(row) });
    }),
  );

  r.post(
    "/:purchaseId/refund",
    handle((req, res) => {
      const { reason } = parse(z.object({ reason: z.string().trim().min(10, "Tell us a bit more (10+ characters)").max(1000) }), req.body);
      const id = Number(req.params.purchaseId);
      const own = db.prepare("SELECT created_at FROM purchases WHERE id = ? AND user_id = ?").get(id, req.user!.id) as
        | { created_at: string }
        | undefined;
      if (!own) throw new HttpError(404, "Purchase not found");
      const ageDays = (Date.now() - Date.parse(own.created_at + "Z")) / 86_400_000;
      if (ageDays > 7) throw new HttpError(400, "Refunds can be requested within 7 days of purchase");
      if (db.prepare("SELECT 1 FROM refunds WHERE purchase_id = ?").get(id)) throw new HttpError(409, "A refund was already requested");
      db.prepare("INSERT INTO refunds (purchase_id, user_id, reason) VALUES (?, ?, ?)").run(id, req.user!.id, reason);
      res.status(201).json({ ok: true });
    }),
  );

  return r;
}

export function dashboardRoutes(db: DB) {
  const r = Router();
  r.use(requireAuth);

  r.get(
    "/",
    handle((req, res) => {
      const uid = req.user!.id;
      const one = <T>(sql: string, ...a: (string | number)[]) => db.prepare(sql).get(...a) as T;

      const purchased = one<{ n: number; avg: number | null }>(
        "SELECT COUNT(*) n, AVG(l.motivation_score) avg FROM purchases p JOIN leads l ON l.id = p.lead_id WHERE p.user_id = ?",
        uid,
      );
      const week = one<{ s: number | null }>(
        "SELECT SUM(-jincoins) s FROM transactions WHERE user_id = ? AND kind = 'purchase' AND created_at >= datetime('now','-7 days')",
        uid,
      );
      const monthly = db
        .prepare(
          `SELECT strftime('%Y-%m', created_at) month, SUM(-jincoins) spent
           FROM transactions WHERE user_id = ? AND kind = 'purchase' AND created_at >= datetime('now','-6 months')
           GROUP BY month ORDER BY month`,
        )
        .all(uid);
      const stages = db.prepare("SELECT stage, COUNT(*) n FROM purchases WHERE user_id = ? GROUP BY stage").all(uid);
      const byState = db
        .prepare(
          "SELECT l.state, COUNT(*) n FROM purchases p JOIN leads l ON l.id = p.lead_id WHERE p.user_id = ? GROUP BY l.state ORDER BY n DESC LIMIT 8",
        )
        .all(uid);
      const recent = (
        db.prepare(`${PURCHASE_SELECT} WHERE p.user_id = ? ORDER BY p.id DESC LIMIT 6`).all(uid) as unknown as PurchaseJoin[]
      ).map(toPurchase);
      const balance = one<{ jincoins: number }>("SELECT jincoins FROM users WHERE id = ?", uid).jincoins;
      const available = one<{ n: number }>("SELECT COUNT(*) n FROM leads WHERE status = 'available'").n;

      res.json({
        stats: {
          jincoins: balance,
          leadsPurchased: purchased.n,
          spentThisWeek: week.s ?? 0,
          averageMotivation: Math.round(purchased.avg ?? 0),
          availableLeads: available,
        },
        monthly,
        stages,
        byState,
        recent,
      });
    }),
  );

  return r;
}
