import jwt from "jsonwebtoken";

type JwtPayload = {
  userId: string;
  username: string;
  role: "user" | "admin";
};

/**
 * Sign JWT for authenticated user.
 */
export function signAccessToken(payload: JwtPayload): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Missing environment variable: JWT_SECRET");
  const expiresIn = (process.env.JWT_EXPIRES_IN ?? "7d") as jwt.SignOptions["expiresIn"];

  return jwt.sign(payload, secret, {
    expiresIn,
  });
}

/**
 * Verify JWT and return typed payload.
 */
export function verifyAccessToken(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Missing environment variable: JWT_SECRET");
  return jwt.verify(token, secret) as JwtPayload;
}

