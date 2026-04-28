import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "./jwt";

export type AuthedRequest = Request & { auth?: { userId: string; email: string } };

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header("authorization") || "";
  const m = header.match(/^Bearer\s+(.+)$/i);
  if (!m) return res.status(401).json({ error: "UNAUTHORIZED" });

  try {
    const payload = verifyAccessToken(m[1]!);
    req.auth = { userId: payload.sub, email: payload.email };
    return next();
  } catch {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }
}

