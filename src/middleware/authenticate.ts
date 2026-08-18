import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload & { sub: string };
    }
  }
}

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) return next(new Error("JWT_SECRET is not configured"));

  try {
    const decoded = jwt.verify(authorization.slice(7), secret);
    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      decoded.type !== "access"
    ) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    req.user = decoded as JwtPayload & { sub: string };
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}
