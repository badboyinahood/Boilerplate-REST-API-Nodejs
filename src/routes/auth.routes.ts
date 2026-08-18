import { Router } from "express";
import {
  login,
  logout,
  me,
  refresh,
  register,
} from "../controllers/auth.controller.ts";
import { authenticate } from "../middleware/authenticate.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "../validators/auth.validator.ts";
import { registry } from "../openapi.ts";
import { rateLimit } from "express-rate-limit";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: "Too many requests, please try again later",
    });
  },
});

router.use(authLimiter);
router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.post("/refresh", validateBody(refreshSchema), refresh);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, me);

const errorResponse = (description: string) => ({ description });

registry.registerPath({
  method: "post",
  path: "/auth/register",
  summary: "Register a user",
  request: {
    body: {
      content: {
        "application/json": { schema: registerSchema },
      },
    },
  },
  responses: {
    201: { description: "Created" },
    400: errorResponse("Validation failed"),
    409: errorResponse("Username or email already taken"),
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  summary: "Log in",
  request: {
    body: {
      content: {
        "application/json": { schema: loginSchema },
      },
    },
  },
  responses: {
    200: { description: "Authenticated" },
    400: errorResponse("Validation failed"),
    401: errorResponse("Invalid credentials"),
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/refresh",
  summary: "Rotate refresh token",
  request: {
    body: {
      content: {
        "application/json": { schema: refreshSchema },
      },
    },
  },
  responses: {
    200: { description: "New token pair" },
    401: errorResponse("Invalid refresh token"),
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/logout",
  summary: "Log out",
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: "Logged out" },
    401: errorResponse("Unauthorized"),
  },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  summary: "Current user profile",
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: "Current user" },
    401: errorResponse("Unauthorized"),
  },
});

export default router;
