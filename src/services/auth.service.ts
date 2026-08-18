import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

function jwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
}

export function generateTokenPair(userId: number) {
  const sub = String(userId);

  return {
    accessToken: jwt.sign({ sub, type: "access" }, jwtSecret(), {
      expiresIn: "15m",
      jwtid: randomUUID(),
    }),
    refreshToken: jwt.sign({ sub, type: "refresh" }, jwtSecret(), {
      expiresIn: "7d",
      jwtid: randomUUID(),
    }),
  };
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
