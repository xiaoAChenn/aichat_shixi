import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../services/jwt";

export type AuthedRequest = Request & {
  authUser?: {
    userId: string;
    username: string;
    role: "user" | "admin";
  };
};

/**
 * JWT authentication middleware.
 */
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization ?? "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const payload = verifyAccessToken(token);
    req.authUser = { userId: payload.userId, username: payload.username, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

/**
 * Admin authorization middleware.
 */
export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.authUser?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  return next();
}

