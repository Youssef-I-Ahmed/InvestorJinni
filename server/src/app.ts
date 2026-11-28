import express from "express";
import cors from "cors";
import type { DB } from "./db/database.js";
import { errorHandler } from "./lib/http.js";
import { adminRoutes } from "./routes/admin.js";
import { authRoutes } from "./routes/auth.js";
import { billingRoutes } from "./routes/billing.js";
import { leadRoutes } from "./routes/leads.js";
import { dashboardRoutes, pipelineRoutes } from "./routes/pipeline.js";

export function createApp(db: DB) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/auth", authRoutes(db));
  app.use("/api/billing", billingRoutes(db));
  app.use("/api/leads", leadRoutes(db));
  app.use("/api/pipeline", pipelineRoutes(db));
  app.use("/api/dashboard", dashboardRoutes(db));
  app.use("/api/admin", adminRoutes(db));
  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

  app.use(errorHandler);
  return app;
}
