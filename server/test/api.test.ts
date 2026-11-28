import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { openDatabase, type DB } from "../src/db/database.js";
import { DEMO_PASSWORD, seed } from "../src/db/seed.js";
import { motivationLevel, motivationScore, priceInJincoins } from "../src/lib/scoring.js";

let db: DB;
let app: ReturnType<typeof createApp>;

async function login(email: string) {
  const res = await request(app).post("/api/auth/login").send({ email, password: DEMO_PASSWORD });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

async function register(email = "new@demo.test") {
  const res = await request(app).post("/api/auth/register").send({
    firstName: "New",
    lastName: "Investor",
    email,
    password: "password123",
    role: "investor",
  });
  return res;
}

beforeEach(() => {
  db = openDatabase(":memory:");
  seed(db, 30);
  app = createApp(db);
});

describe("scoring", () => {
  it("scores a distressed, discounted, urgent sale as very high", () => {
    const score = motivationScore({
      reason: "foreclosure",
      timeline: "asap",
      condition: "distressed",
      occupancy: "vacant",
      askingPrice: 150_000,
      estimatedValue: 220_000,
      listedWithAgent: false,
    });
    expect(score).toBeGreaterThanOrEqual(80);
    expect(motivationLevel(score)).toBe("Very High");
  });

  it("penalises listed, full-price, flexible sellers", () => {
    const score = motivationScore({
      reason: "other",
      timeline: "flexible",
      condition: "excellent",
      occupancy: "owner occupied",
      askingPrice: 300_000,
      estimatedValue: 280_000,
      listedWithAgent: true,
    });
    expect(score).toBeLessThan(20);
  });

  it("prices exclusive leads above non-exclusive ones", () => {
    expect(priceInJincoins(70, "exclusive")).toBeGreaterThan(priceInJincoins(70, "non_exclusive"));
  });
});

describe("auth", () => {
  it("registers, then rejects a duplicate email", async () => {
    const first = await register();
    expect(first.status).toBe(201);
    expect(first.body.user.plan).toBe("none");
    expect((await register()).status).toBe(409);
  });

  it("refuses refunds outside the 7-day window", async () => {
    const investor = await login("investor@demo.test");
    const old = db.prepare("SELECT id FROM purchases WHERE user_id = 1 AND created_at < datetime('now','-7 days') LIMIT 1").get() as { id: number };
    const res = await request(app)
      .post(`/api/pipeline/${old.id}/refund`)
      .set("Authorization", `Bearer ${investor}`)
      .send({ reason: "Changed my mind about this one." });
    expect(res.status).toBe(400);
  });

  it("rejects a wrong password and unauthenticated requests", async () => {
    const bad = await request(app).post("/api/auth/login").send({ email: "investor@demo.test", password: "nope" });
    expect(bad.status).toBe(401);
    expect((await request(app).get("/api/leads")).status).toBe(401);
  });
});

describe("marketplace purchase", () => {
  it("hides contact details until purchase, then reveals them and deducts Jincoins", async () => {
    const token = await login("investor@demo.test");
    const list = await request(app).get("/api/leads?state=FL").set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);
    const lead = list.body.leads.find((l: { leadType: string }) => l.leadType === "exclusive");
    expect(lead).toBeDefined();
    expect(lead.phone).toBeUndefined();
    expect(lead.ownerName).toBeUndefined();
    expect(lead.streetPreview).not.toMatch(/\d|Oak|Maple|Cedar|Pine|Elm|Willow|Lakeview|Hillcrest|Sunset|Ridge|Magnolia|Birch/);

    const before = (await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)).body.user.jincoins;
    const buy = await request(app).post(`/api/leads/${lead.id}/purchase`).set("Authorization", `Bearer ${token}`);
    expect(buy.status).toBe(201);
    expect(buy.body.lead.phone).toMatch(/555/);
    expect(buy.body.jincoins).toBe(before - lead.priceJincoins);

    // Exclusive: it disappears from the marketplace and can't be bought twice.
    const again = await request(app).post(`/api/leads/${lead.id}/purchase`).set("Authorization", `Bearer ${token}`);
    expect(again.status).toBe(409);
  });

  it("blocks purchases without a plan and without enough Jincoins", async () => {
    const res = await register("broke@demo.test");
    const token = res.body.token;
    const lead = db.prepare("SELECT id FROM leads WHERE status = 'available' AND state = 'FL' LIMIT 1").get() as { id: number };

    const noPlan = await request(app).post(`/api/leads/${lead.id}/purchase`).set("Authorization", `Bearer ${token}`);
    expect(noPlan.status).toBe(402);

    await request(app).post("/api/billing/subscribe").set("Authorization", `Bearer ${token}`).send({ planId: "payg" });
    const noCoins = await request(app).post(`/api/leads/${lead.id}/purchase`).set("Authorization", `Bearer ${token}`);
    expect(noCoins.status).toBe(402);
    expect(noCoins.body.error).toMatch(/Jincoins/);

    // The failed purchase must not have touched the lead.
    const status = db.prepare("SELECT status FROM leads WHERE id = ?").get(lead.id) as { status: string };
    expect(status.status).toBe("available");
  });
});

describe("pipeline and refunds", () => {
  it("moves a purchased lead between stages and handles a refund end to end", async () => {
    const investor = await login("investor@demo.test");
    // Buy a fresh lead so it's inside the 7-day refund window.
    const fresh = db.prepare("SELECT id FROM leads WHERE status = 'available' AND state = 'TX' LIMIT 1").get() as { id: number };
    await request(app).post(`/api/leads/${fresh.id}/purchase`).set("Authorization", `Bearer ${investor}`).expect(201);
    const pipe = await request(app).get("/api/pipeline").set("Authorization", `Bearer ${investor}`);
    const item = pipe.body.items.find((i: { lead: { id: number } }) => i.lead.id === fresh.id);

    const moved = await request(app)
      .patch(`/api/pipeline/${item.purchaseId}`)
      .set("Authorization", `Bearer ${investor}`)
      .send({ stage: "negotiation", notes: "Offer sent at $210k" });
    expect(moved.body.item.stage).toBe("negotiation");

    const refund = await request(app)
      .post(`/api/pipeline/${item.purchaseId}/refund`)
      .set("Authorization", `Bearer ${investor}`)
      .send({ reason: "Owner says the property was already sold." });
    expect(refund.status).toBe(201);

    const admin = await login("admin@demo.test");
    expect((await request(app).get("/api/admin/refunds").set("Authorization", `Bearer ${investor}`)).status).toBe(403);
    const queue = await request(app).get("/api/admin/refunds").set("Authorization", `Bearer ${admin}`);
    const pending = queue.body.refunds.find((r: { purchase_id: number }) => r.purchase_id === item.purchaseId);

    const before = (await request(app).get("/api/auth/me").set("Authorization", `Bearer ${investor}`)).body.user.jincoins;
    await request(app).post(`/api/admin/refunds/${pending.id}/approve`).set("Authorization", `Bearer ${admin}`).expect(200);
    const after = (await request(app).get("/api/auth/me").set("Authorization", `Bearer ${investor}`)).body.user.jincoins;
    expect(after).toBe(before + item.price);
  });
});

describe("lead submission", () => {
  it("scores a submitted lead and publishes it only after admin approval", async () => {
    const realtor = await login("realtor@demo.test");
    const sub = await request(app).post("/api/leads/submit").set("Authorization", `Bearer ${realtor}`).send({
      ownerName: "Test Owner",
      phone: "(555) 555-0100",
      address: "12 Test St",
      city: "Tampa",
      county: "Hillsborough",
      state: "fl",
      zip: "33610",
      propertyType: "Single Family",
      askingPrice: 180000,
      estimatedValue: 240000,
      reason: "divorce",
      timeline: "asap",
      condition: "needs work",
      occupancy: "vacant",
    });
    expect(sub.status).toBe(201);
    expect(sub.body.motivationScore).toBeGreaterThan(60);

    const admin = await login("admin@demo.test");
    await request(app).post(`/api/admin/submissions/${sub.body.id}/approve`).set("Authorization", `Bearer ${admin}`).expect(200);
    const row = db.prepare("SELECT status, state FROM leads WHERE id = ?").get(sub.body.id) as { status: string; state: string };
    expect(row).toEqual({ status: "available", state: "FL" });
  });
});
