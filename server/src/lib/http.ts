import { randomBytes } from "node:crypto";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodError, type ZodTypeAny, type z } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface AuthUser {
  id: number;
  role: "investor" | "realtor" | "admin";
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

/**
 * Fail closed in production: a missing or weak secret would let anyone mint
 * tokens.
 */
function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set (32+ chars) in production");
  // Never a fixed fallback: local runs get a random per-process secret (sessions reset on restart).
  return randomBytes(48).toString("hex");
}

export const JWT_SECRET = resolveJwtSecret();

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, "Sign in required"));
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as AuthUser;
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    next(new HttpError(401, "Session expired — please sign in again"));
  }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== "admin") return next(new HttpError(403, "Admins only"));
  next();
};

export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  return schema.parse(data);
}

/** Wraps sync/async handlers so thrown errors reach the error middleware. */
export const handle =
  (fn: (req: Request, res: Response) => unknown): RequestHandler =>
  (req, res, next) => {
    try {
      const out = fn(req, res);
      if (out instanceof Promise) out.catch(next);
    } catch (err) {
      next(err);
    }
  };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message ?? "Invalid input", issues: err.issues });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
}
