import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";
import type { ZodType } from "zod";
import { removeTemporaryFile } from "./upload.ts";

type Target = "body" | "params" | "query";

function validate(schema: ZodType, target: Target): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      if (target === "body" && req.file) {
        void removeTemporaryFile(req.file.path);
      }

      return res.status(400).json({
        error: "Validation failed",
        details: result.error.flatten(),
      });
    }

    if (target === "body") req.body = result.data;
    else res.locals[target] = result.data;

    next();
  };
}

export const validateBody = (schema: ZodType) => validate(schema, "body");
export const validateParams = (schema: ZodType) => validate(schema, "params");
export const validateQuery = (schema: ZodType) => validate(schema, "query");
