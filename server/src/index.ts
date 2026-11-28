import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import express from "express";
import { createApp } from "./app.js";
import { openDatabase } from "./db/database.js";
import { seed } from "./db/seed.js";

const here = dirname(fileURLToPath(import.meta.url));
const dbFile = process.env.DB_FILE ?? join(here, "../data/jinni.db");
const isNew = !existsSync(dbFile);

const db = openDatabase(dbFile);
// Demo users have a published password: never seed them into a production database
// unless SEED_DEMO=true is set on purpose.
if (isNew && (process.env.NODE_ENV !== "production" || process.env.SEED_DEMO === "true")) {
  seed(db);
  console.log("Seeded a fresh demo database at", dbFile);
}

const app = createApp(db);

// In production, serve the built client from the same origin.
const clientDist = join(here, "../../client/dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(join(clientDist, "index.html")));
}

// API_PORT (not PORT) so tools that inject PORT for the web dev server don't collide.
const port = Number(process.env.API_PORT ?? 3001);
app.listen(port, () => console.log(`Investor Jinni API listening on http://localhost:${port}`));
