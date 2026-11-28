import bcrypt from "bcryptjs";
import type { DB } from "./database.js";
import {
  CONDITIONS,
  OCCUPANCIES,
  REASONS,
  TIMELINES,
  motivationScore,
  priceInJincoins,
  type Condition,
  type Occupancy,
  type Reason,
  type Timeline,
} from "../lib/scoring.js";

/** Demo accounts — local test data only, documented in the README. */
export const DEMO_PASSWORD = "demo1234";
export const DEMO_USERS = [
  { email: "investor@demo.test", first: "Maya", last: "Carter", role: "investor", plan: "beginner", coins: 320 },
  { email: "realtor@demo.test", first: "Omar", last: "Haddad", role: "realtor", plan: "payg", coins: 60 },
  { email: "admin@demo.test", first: "Admin", last: "Jinni", role: "admin", plan: "beginner", coins: 0 },
] as const;

const MARKETS: [city: string, county: string, state: string, zip: string, base: number][] = [
  ["Columbus", "Franklin", "OH", "43215", 210_000],
  ["Cleveland", "Cuyahoga", "OH", "44113", 165_000],
  ["Atlanta", "Fulton", "GA", "30310", 285_000],
  ["Savannah", "Chatham", "GA", "31401", 240_000],
  ["Tampa", "Hillsborough", "FL", "33610", 320_000],
  ["Jacksonville", "Duval", "FL", "32209", 255_000],
  ["Orlando", "Orange", "FL", "32805", 300_000],
  ["Houston", "Harris", "TX", "77021", 245_000],
  ["Dallas", "Dallas", "TX", "75216", 270_000],
  ["San Antonio", "Bexar", "TX", "78207", 215_000],
  ["Charlotte", "Mecklenburg", "NC", "28208", 290_000],
  ["Raleigh", "Wake", "NC", "27610", 310_000],
  ["Sacramento", "Sacramento", "CA", "95820", 430_000],
  ["Fresno", "Fresno", "CA", "93702", 335_000],
  ["Tacoma", "Pierce", "WA", "98404", 415_000],
  ["Philadelphia", "Philadelphia", "PA", "19132", 175_000],
  ["Birmingham", "Jefferson", "AL", "35208", 140_000],
  ["Denver", "Denver", "CO", "80219", 455_000],
  ["Memphis", "Shelby", "TN", "38106", 130_000],
  ["Indianapolis", "Marion", "IN", "46218", 165_000],
];

const STREETS = ["Oak", "Maple", "Cedar", "Pine", "Elm", "Willow", "Lakeview", "Hillcrest", "Sunset", "Ridge", "Magnolia", "Birch"];
const SUFFIX = ["St", "Ave", "Dr", "Ln", "Ct", "Rd"];
const FIRST = ["James", "Linda", "Robert", "Patricia", "Michael", "Barbara", "David", "Susan", "Carlos", "Angela", "Kevin", "Denise", "Tyrone", "Rosa"];
const LAST = ["Johnson", "Williams", "Brown", "Garcia", "Miller", "Davis", "Martinez", "Wilson", "Anderson", "Thomas", "Moore", "Jackson"];
const TYPES = ["Single Family", "Single Family", "Single Family", "Multi Family", "Condo", "Townhouse", "Mobile Home", "Land"];

/** Small deterministic PRNG so every fresh database looks the same. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export function seed(db: DB, leadCount = 72) {
  const rand = rng(42);
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!;
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  const insertUser = db.prepare(
    "INSERT INTO users (email, password_hash, first_name, last_name, role, plan, jincoins, buy_box) VALUES (?,?,?,?,?,?,?,?)",
  );
  for (const u of DEMO_USERS) {
    insertUser.run(u.email, hash, u.first, u.last, u.role, u.plan, u.coins, JSON.stringify({ states: ["FL", "TX", "GA"], propertyTypes: ["Single Family"] }));
  }

  const insertLead = db.prepare(
    `INSERT INTO leads (owner_name, phone, email, address, city, county, state, zip, property_type, bedrooms, bathrooms,
       sqft, asking_price, estimated_value, reason, timeline, condition, occupancy, listed_with_agent, motivation_score,
       price_jincoins, lead_type, status, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now', ?))`,
  );

  for (let i = 0; i < leadCount; i++) {
    const [city, county, state, zip, base] = pick(MARKETS);
    const type = pick(TYPES);
    const isLand = type === "Land";
    const beds = isLand ? null : 2 + Math.floor(rand() * 4);
    const value = Math.round((base * (0.75 + rand() * 0.6)) / 1000) * 1000;
    const discount = 0.02 + rand() * 0.3;
    const asking = Math.round((value * (1 - discount)) / 1000) * 1000;
    const reason = pick(Object.keys(REASONS) as Reason[]);
    const timeline = pick(Object.keys(TIMELINES) as Timeline[]);
    const condition = pick(Object.keys(CONDITIONS) as Condition[]);
    const occupancy = pick(Object.keys(OCCUPANCIES) as Occupancy[]);
    const listed = rand() < 0.12;
    const score = motivationScore({ reason, timeline, condition, occupancy, askingPrice: asking, estimatedValue: value, listedWithAgent: listed });
    const leadType = rand() < 0.78 ? "exclusive" : "non_exclusive";
    const first = pick(FIRST);
    const last = pick(LAST);

    insertLead.run(
      `${first} ${last}`,
      `(${200 + Math.floor(rand() * 700)}) 555-${String(Math.floor(rand() * 10000)).padStart(4, "0")}`,
      `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
      `${100 + Math.floor(rand() * 9800)} ${pick(STREETS)} ${pick(SUFFIX)}`,
      city, county, state, zip, type,
      beds,
      isLand ? null : 1 + Math.floor(rand() * 3) + (rand() < 0.4 ? 0.5 : 0),
      isLand ? null : 900 + Math.floor(rand() * 2200),
      asking, value, reason, timeline, condition, occupancy, listed ? 1 : 0, score,
      priceInJincoins(score, leadType), leadType, "available",
      `-${Math.floor(rand() * 20 * 24)} hours`,
    );
  }

  // Give the demo investor a populated pipeline, dashboard and spend history.
  const investorId = 1;
  const stages = ["new", "contacted", "in_conversation", "proposal_sent", "negotiation", "closed_won", "closed_lost", "contacted"];
  const owned = db.prepare("SELECT id, price_jincoins, city, state FROM leads WHERE state IN ('FL','TX','GA','OH','NC') AND lead_type = 'exclusive' LIMIT 8").all() as {
    id: number; price_jincoins: number; city: string; state: string;
  }[];
  owned.forEach((lead, i) => {
    const ago = `-${i * 19 + 2} days`;
    db.prepare("UPDATE leads SET status = 'sold' WHERE id = ?").run(lead.id);
    db.prepare("INSERT INTO purchases (lead_id, user_id, price, stage, notes, created_at, updated_at) VALUES (?,?,?,?,?, datetime('now', ?), datetime('now', ?))").run(
      lead.id, investorId, lead.price_jincoins, stages[i]!, i % 3 === 0 ? "Seller prefers text after 5pm." : "", ago, ago,
    );
    db.prepare("INSERT INTO transactions (user_id, kind, jincoins, description, created_at) VALUES (?, 'purchase', ?, ?, datetime('now', ?))").run(
      investorId, -lead.price_jincoins, `Lead #${lead.id} — ${lead.city}, ${lead.state}`, ago,
    );
  });
  db.prepare("INSERT INTO transactions (user_id, kind, jincoins, amount_usd, description, created_at) VALUES (1, 'plan', 450, 699, 'Beginner plan — first month', datetime('now','-160 days'))").run();

  // A couple of items waiting in the admin queues.
  db.prepare(
    `INSERT INTO leads (owner_name, phone, address, city, county, state, zip, property_type, bedrooms, bathrooms, sqft,
       asking_price, estimated_value, reason, timeline, condition, occupancy, listed_with_agent, motivation_score,
       price_jincoins, lead_type, status, submitted_by)
     VALUES ('Gloria Reyes', '(813) 555-0142', '4417 Palm Ave', 'Tampa', 'Hillsborough', 'FL', '33610', 'Single Family', 3, 2, 1450,
       238000, 305000, 'probate', '30 days', 'needs work', 'vacant', 0, 85, 36, 'exclusive', 'pending', 2)`,
  ).run();
  const firstPurchase = db.prepare("SELECT id FROM purchases WHERE user_id = 1 ORDER BY id LIMIT 1").get() as { id: number } | undefined;
  if (firstPurchase) {
    db.prepare("INSERT INTO refunds (purchase_id, user_id, reason) VALUES (?, 1, 'Phone number is disconnected and the email bounced.')").run(firstPurchase.id);
  }
}
