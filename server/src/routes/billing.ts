import { Router } from "express";
import { z } from "zod";
import { inTransaction, type DB } from "../db/database.js";
import { HttpError, handle, parse, requireAuth } from "../lib/http.js";
import { JINCOIN_PACKS, PLANS, findPack, findPlan } from "../lib/plans.js";
import { getUser, publicUser } from "./auth.js";

/**
 * Billing is simulated: the original product used Stripe Checkout. This rebuild
 * keeps the same flow (choose → checkout → success → credits applied) without
 * any payment provider or keys, so it runs anywhere.
 */
export function billingRoutes(db: DB) {
  const r = Router();

  r.get("/plans", (_req, res) => res.json({ plans: PLANS, packs: JINCOIN_PACKS }));

  r.post(
    "/subscribe",
    requireAuth,
    handle((req, res) => {
      const { planId } = parse(z.object({ planId: z.string() }), req.body);
      const plan = findPlan(planId);
      if (!plan) throw new HttpError(404, "Plan not found");

      inTransaction(db, () => {
        db.prepare("UPDATE users SET plan = ?, jincoins = jincoins + ? WHERE id = ?").run(plan.id, plan.jincoins, req.user!.id);
        db.prepare(
          "INSERT INTO transactions (user_id, kind, jincoins, amount_usd, description) VALUES (?, 'plan', ?, ?, ?)",
        ).run(req.user!.id, plan.jincoins, plan.priceUsd, `${plan.name} plan — first month`);
      });
      res.json({ user: publicUser(getUser(db, req.user!.id)!) });
    }),
  );

  r.post(
    "/topup",
    requireAuth,
    handle((req, res) => {
      const { packId } = parse(z.object({ packId: z.string() }), req.body);
      const pack = findPack(packId);
      if (!pack) throw new HttpError(404, "Jincoin pack not found");
      const user = getUser(db, req.user!.id)!;
      if (user.plan === "none") throw new HttpError(402, "Choose a plan before buying Jincoins");

      inTransaction(db, () => {
        db.prepare("UPDATE users SET jincoins = jincoins + ? WHERE id = ?").run(pack.jincoins, user.id);
        db.prepare(
          "INSERT INTO transactions (user_id, kind, jincoins, amount_usd, description) VALUES (?, 'topup', ?, ?, ?)",
        ).run(user.id, pack.jincoins, pack.priceUsd, `${pack.jincoins} Jincoins`);
      });
      res.json({ user: publicUser(getUser(db, user.id)!) });
    }),
  );

  r.get(
    "/transactions",
    requireAuth,
    handle((req, res) => {
      const rows = db
        .prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50")
        .all(req.user!.id);
      res.json({ transactions: rows });
    }),
  );

  return r;
}
