import { Router } from "express";
import { z } from "zod";
import { inTransaction, type DB } from "../db/database.js";
import { HttpError, handle, parse, requireAdmin, requireAuth } from "../lib/http.js";
import { publicUser, type UserRow } from "./auth.js";
import { fullLead, type LeadRow } from "./leads.js";

export function adminRoutes(db: DB) {
  const r = Router();
  r.use(requireAuth, requireAdmin);

  r.get(
    "/overview",
    handle((_req, res) => {
      const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n ?? 0;
      res.json({
        users: n("SELECT COUNT(*) n FROM users WHERE role != 'admin'"),
        activeSubscribers: n("SELECT COUNT(*) n FROM users WHERE plan != 'none' AND role != 'admin'"),
        availableLeads: n("SELECT COUNT(*) n FROM leads WHERE status = 'available'"),
        soldLeads: n("SELECT COUNT(*) n FROM leads WHERE status = 'sold'"),
        pendingSubmissions: n("SELECT COUNT(*) n FROM leads WHERE status = 'pending'"),
        pendingRefunds: n("SELECT COUNT(*) n FROM refunds WHERE status = 'pending'"),
        revenueUsd: n("SELECT COALESCE(SUM(amount_usd),0) n FROM transactions"),
        topStates: db
          .prepare("SELECT l.state, COUNT(*) n FROM purchases p JOIN leads l ON l.id = p.lead_id GROUP BY l.state ORDER BY n DESC LIMIT 8")
          .all(),
      });
    }),
  );

  r.get(
    "/users",
    handle((_req, res) => {
      const rows = db
        .prepare(
          `SELECT u.*, (SELECT COUNT(*) FROM purchases p WHERE p.user_id = u.id) AS purchases
           FROM users u ORDER BY u.id DESC`,
        )
        .all() as unknown as (UserRow & { purchases: number })[];
      res.json({ users: rows.map((u) => ({ ...publicUser(u), purchases: u.purchases })) });
    }),
  );

  r.post(
    "/users/:id/jincoins",
    handle((req, res) => {
      const { amount, note } = parse(
        z.object({ amount: z.number().int().min(1).max(10000), note: z.string().trim().max(120).default("Admin grant") }),
        req.body,
      );
      const id = Number(req.params.id);
      inTransaction(db, () => {
        const info = db.prepare("UPDATE users SET jincoins = jincoins + ? WHERE id = ?").run(amount, id);
        if (info.changes === 0) throw new HttpError(404, "User not found");
        db.prepare("INSERT INTO transactions (user_id, kind, jincoins, description) VALUES (?, 'admin_grant', ?, ?)").run(id, amount, note);
      });
      res.json({ ok: true });
    }),
  );

  r.get(
    "/submissions",
    handle((_req, res) => {
      const rows = db
        .prepare(
          `SELECT l.*, u.first_name || ' ' || u.last_name AS submitter
           FROM leads l LEFT JOIN users u ON u.id = l.submitted_by
           WHERE l.status = 'pending' ORDER BY l.id DESC`,
        )
        .all() as unknown as (LeadRow & { submitter: string | null })[];
      res.json({ submissions: rows.map((l) => ({ ...fullLead(l), submitter: l.submitter })) });
    }),
  );

  r.post(
    "/submissions/:id/:decision",
    handle((req, res) => {
      const decision = req.params.decision;
      if (decision !== "approve" && decision !== "reject") throw new HttpError(400, "Unknown decision");
      const info = db
        .prepare("UPDATE leads SET status = ?, created_at = datetime('now') WHERE id = ? AND status = 'pending'")
        .run(decision === "approve" ? "available" : "rejected", Number(req.params.id));
      if (info.changes === 0) throw new HttpError(404, "Submission not found or already reviewed");
      res.json({ ok: true });
    }),
  );

  r.get(
    "/refunds",
    handle((_req, res) => {
      const rows = db
        .prepare(
          `SELECT r.*, p.price, p.lead_id, l.city, l.state, u.email, u.first_name || ' ' || u.last_name AS user_name
           FROM refunds r
           JOIN purchases p ON p.id = r.purchase_id
           JOIN leads l ON l.id = p.lead_id
           JOIN users u ON u.id = r.user_id
           ORDER BY (r.status = 'pending') DESC, r.id DESC`,
        )
        .all();
      res.json({ refunds: rows });
    }),
  );

  r.post(
    "/refunds/:id/:decision",
    handle((req, res) => {
      const decision = req.params.decision;
      if (decision !== "approve" && decision !== "reject") throw new HttpError(400, "Unknown decision");
      const id = Number(req.params.id);
      inTransaction(db, () => {
        const refund = db
          .prepare(
            `SELECT r.*, p.price, p.lead_id FROM refunds r JOIN purchases p ON p.id = r.purchase_id
             WHERE r.id = ? AND r.status = 'pending'`,
          )
          .get(id) as { user_id: number; price: number; lead_id: number; purchase_id: number } | undefined;
        if (!refund) throw new HttpError(404, "Refund not found or already resolved");

        db.prepare("UPDATE refunds SET status = ?, resolved_at = datetime('now') WHERE id = ?").run(
          decision === "approve" ? "approved" : "rejected",
          id,
        );
        if (decision === "approve") {
          db.prepare("UPDATE users SET jincoins = jincoins + ? WHERE id = ?").run(refund.price, refund.user_id);
          db.prepare("INSERT INTO transactions (user_id, kind, jincoins, description) VALUES (?, 'refund', ?, ?)").run(
            refund.user_id,
            refund.price,
            `Refund for lead #${refund.lead_id}`,
          );
          db.prepare("UPDATE purchases SET stage = 'closed_lost' WHERE id = ?").run(refund.purchase_id);
        }
      });
      res.json({ ok: true });
    }),
  );

  return r;
}
