import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { DB } from "../db/database.js";
import { HttpError, handle, parse, requireAuth, signToken } from "../lib/http.js";

export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: "investor" | "realtor" | "admin";
  plan: "none" | "payg" | "beginner";
  jincoins: number;
  buy_box: string;
  created_at: string;
}

export function publicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.first_name,
    lastName: u.last_name,
    role: u.role,
    plan: u.plan,
    jincoins: u.jincoins,
    buyBox: JSON.parse(u.buy_box || "{}"),
    createdAt: u.created_at,
  };
}

export const getUser = (db: DB, id: number) =>
  db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;

const buyBoxSchema = z
  .object({
    states: z.array(z.string().length(2)).max(20).default([]),
    propertyTypes: z.array(z.string()).max(10).default([]),
    maxPrice: z.number().int().positive().optional(),
    minMotivation: z.number().int().min(0).max(100).optional(),
  })
  .default({});

const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["investor", "realtor"]),
  buyBox: buyBoxSchema,
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export function authRoutes(db: DB) {
  const r = Router();

  r.post(
    "/register",
    handle((req, res) => {
      const body = parse(registerSchema, req.body);
      const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(body.email);
      if (exists) throw new HttpError(409, "An account with this email already exists");

      const hash = bcrypt.hashSync(body.password, 10);
      const info = db
        .prepare(
          `INSERT INTO users (email, password_hash, first_name, last_name, role, buy_box)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(body.email, hash, body.firstName, body.lastName, body.role, JSON.stringify(body.buyBox));
      const user = getUser(db, Number(info.lastInsertRowid))!;
      res.status(201).json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
    }),
  );

  r.post(
    "/login",
    handle((req, res) => {
      const body = parse(loginSchema, req.body);
      const user = db.prepare("SELECT * FROM users WHERE email = ?").get(body.email) as UserRow | undefined;
      if (!user || !bcrypt.compareSync(body.password, user.password_hash)) {
        throw new HttpError(401, "Invalid email or password");
      }
      res.json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
    }),
  );

  r.get(
    "/me",
    requireAuth,
    handle((req, res) => {
      const user = getUser(db, req.user!.id);
      if (!user) throw new HttpError(401, "Account not found");
      res.json({ user: publicUser(user) });
    }),
  );

  r.patch(
    "/me",
    requireAuth,
    handle((req, res) => {
      const body = parse(
        z.object({
          firstName: z.string().trim().min(1).max(50).optional(),
          lastName: z.string().trim().min(1).max(50).optional(),
          buyBox: buyBoxSchema.optional(),
        }),
        req.body,
      );
      const current = getUser(db, req.user!.id)!;
      db.prepare("UPDATE users SET first_name = ?, last_name = ?, buy_box = ? WHERE id = ?").run(
        body.firstName ?? current.first_name,
        body.lastName ?? current.last_name,
        body.buyBox ? JSON.stringify(body.buyBox) : current.buy_box,
        current.id,
      );
      res.json({ user: publicUser(getUser(db, current.id)!) });
    }),
  );

  return r;
}
