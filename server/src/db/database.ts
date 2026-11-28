import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type DB = DatabaseSync;

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'investor' CHECK (role IN ('investor','realtor','admin')),
  plan          TEXT NOT NULL DEFAULT 'none' CHECK (plan IN ('none','payg','beginner')),
  jincoins      INTEGER NOT NULL DEFAULT 0 CHECK (jincoins >= 0),
  buy_box       TEXT NOT NULL DEFAULT '{}',
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_name         TEXT NOT NULL,
  phone              TEXT NOT NULL,
  email              TEXT,
  address            TEXT NOT NULL,
  city               TEXT NOT NULL,
  county             TEXT NOT NULL,
  state              TEXT NOT NULL,
  zip                TEXT NOT NULL,
  property_type      TEXT NOT NULL,
  bedrooms           INTEGER,
  bathrooms          REAL,
  sqft               INTEGER,
  asking_price       INTEGER NOT NULL,
  estimated_value    INTEGER NOT NULL,
  reason             TEXT NOT NULL,
  timeline           TEXT NOT NULL,
  condition          TEXT NOT NULL,
  occupancy          TEXT NOT NULL,
  listed_with_agent  INTEGER NOT NULL DEFAULT 0,
  motivation_score   INTEGER NOT NULL,
  price_jincoins     INTEGER NOT NULL,
  lead_type          TEXT NOT NULL DEFAULT 'exclusive' CHECK (lead_type IN ('exclusive','non_exclusive')),
  status             TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('pending','available','sold','rejected')),
  submitted_by       INTEGER REFERENCES users(id),
  created_at         TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_leads_market ON leads (status, state, motivation_score);

CREATE TABLE IF NOT EXISTS purchases (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id     INTEGER NOT NULL REFERENCES leads(id),
  user_id     INTEGER NOT NULL REFERENCES users(id),
  price       INTEGER NOT NULL,
  stage       TEXT NOT NULL DEFAULT 'new',
  notes       TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (lead_id, user_id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  kind         TEXT NOT NULL CHECK (kind IN ('plan','topup','purchase','refund','admin_grant')),
  jincoins     INTEGER NOT NULL,
  amount_usd   REAL NOT NULL DEFAULT 0,
  description  TEXT NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS refunds (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_id  INTEGER NOT NULL UNIQUE REFERENCES purchases(id),
  user_id      INTEGER NOT NULL REFERENCES users(id),
  reason       TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at  TEXT
);
`;

export function openDatabase(file: string): DB {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

/** Runs `fn` inside a SQLite transaction, rolling back on any thrown error. */
export function inTransaction<T>(db: DB, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
