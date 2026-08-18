import type { Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import createError from "http-errors";
import prisma from "../../prisma/client.ts";
import logger from "../logger.ts";
import {
  generateTokenPair,
  hashPassword,
  verifyPassword,
} from "../services/auth.service.ts";
import type {
  LoginInput,
  RefreshInput,
  RegisterInput,
} from "../validators/auth.validator.ts";

const publicUser = {
  id: true,
  username: true,
  email: true,
  name: true,
} as const;

function secret() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return process.env.JWT_SECRET;
}

async function replaceRefreshToken(userId: number, refreshToken: string) {
  await prisma.$transaction([
    prisma.refreshToken.deleteMany({ where: { userId } }),
    prisma.refreshToken.create({ data: { userId, token: refreshToken } }),
  ]);
}

export async function register(
  req: Request<{}, {}, RegisterInput>,
  res: Response,
) {
  const { username, email, password, name } = req.body;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { id: true },
  });

  if (existing) throw createError(409, "Username or email already taken");

  const user = await prisma.user.create({
    data: {
      username,
      email,
      name,
      password: await hashPassword(password),
    },
    select: publicUser,
  });
  const tokens = generateTokenPair(user.id);

  await replaceRefreshToken(user.id, tokens.refreshToken);
  logger.info({ userId: user.id, username }, "User registered");

  res.status(201).json({ user, ...tokens });
}

export async function login(
  req: Request<{}, {}, LoginInput>,
  res: Response,
) {
  const { username, password } = req.body;
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await verifyPassword(password, user.password))) {
    throw createError(401, "Invalid credentials");
  }

  const tokens = generateTokenPair(user.id);

  await replaceRefreshToken(user.id, tokens.refreshToken);
  logger.info({ userId: user.id, username }, "User logged in");

  const { password: _password, createdAt: _createdAt, ...safeUser } = user;

  res.json({ user: safeUser, ...tokens });
}

export async function refresh(
  req: Request<{}, {}, RefreshInput>,
  res: Response,
) {
  const oldToken = req.body.refreshToken;

  try {
    const payload = jwt.verify(oldToken, secret()) as JwtPayload;

    if (!payload.sub || payload.type !== "refresh") throw new Error("Invalid token");

    const stored = await prisma.refreshToken.findUnique({
      where: { token: oldToken },
    });

    if (!stored || stored.userId !== Number(payload.sub)) {
      throw new Error("Missing token");
    }

    const tokens = generateTokenPair(stored.userId);

    await replaceRefreshToken(stored.userId, tokens.refreshToken);

    res.json(tokens);
  } catch {
    throw createError(401, "Invalid refresh token");
  }
}

export async function logout(req: Request, res: Response) {
  await prisma.refreshToken.deleteMany({
    where: { userId: Number(req.user!.sub) },
  });

  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: Number(req.user!.sub) },
    select: { ...publicUser, createdAt: true },
  });

  if (!user) throw createError(404, "User not found");

  res.json(user);
}
