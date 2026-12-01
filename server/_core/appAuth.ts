import crypto from "node:crypto";
import { parse } from "cookie";
import type { Request, Response } from "express";
import { getSessionCookieOptions } from "./cookies";

export const APP_AUTH_COOKIE = "vendasmensais_auth";

function configuredPassword() {
  return process.env.APP_LOGIN_PASSWORD ?? "";
}

function sessionToken() {
  const secret = process.env.MANUS_JWT_SECRET || configuredPassword();
  return crypto.createHmac("sha256", secret).update("vendasmensais-session").digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function isAppPasswordConfigured() {
  return configuredPassword().length >= 8;
}

export function isAppAuthenticated(req: Request) {
  const cookies = parse(req.headers.cookie ?? "");
  return isAppPasswordConfigured() && safeEqual(cookies[APP_AUTH_COOKIE] ?? "", sessionToken());
}

export function registerAppAuthRoutes(app: import("express").Express) {
  app.get("/api/auth/status", (req, res) => {
    res.json({ configured: isAppPasswordConfigured(), authenticated: isAppAuthenticated(req) });
  });

  app.post("/api/auth/login", (req, res) => {
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!isAppPasswordConfigured()) {
      res.status(503).json({ error: "A palavra-passe do painel ainda não foi configurada." });
      return;
    }
    if (!safeEqual(password, configuredPassword())) {
      res.status(401).json({ error: "Palavra-passe incorreta." });
      return;
    }
    res.cookie(APP_AUTH_COOKIE, sessionToken(), { ...getSessionCookieOptions(req), maxAge: 1000 * 60 * 60 * 24 * 30 });
    res.json({ ok: true });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie(APP_AUTH_COOKIE, { ...getSessionCookieOptions(req), maxAge: -1 });
    res.json({ ok: true });
  });
}
