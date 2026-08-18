import jwt, { type JwtPayload } from "jsonwebtoken";
import { beforeAll, describe, expect, it } from "vitest";
import {
  generateTokenPair,
  hashPassword,
  verifyPassword,
} from "../src/services/auth.service.ts";

describe("authentication helpers", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "test-secret-key";
  });

  it("generates a valid access token", () => {
    const { accessToken } = generateTokenPair(42);
    const payload = jwt.verify(
      accessToken,
      process.env.JWT_SECRET!,
    ) as JwtPayload;

    expect(payload.sub).toBe("42");
    expect(payload.type).toBe("access");
  });

  it("generates a valid refresh token", () => {
    const { accessToken, refreshToken } = generateTokenPair(42);
    const payload = jwt.verify(
      refreshToken,
      process.env.JWT_SECRET!,
    ) as JwtPayload;

    expect(payload.sub).toBe("42");
    expect(payload.type).toBe("refresh");
    expect(refreshToken).not.toBe(accessToken);
  });

  it("hashes and verifies a password", async () => {
    const password = "secret123";
    const hash = await hashPassword(password);

    expect(hash).not.toBe(password);
    await expect(verifyPassword(password, hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });
});
