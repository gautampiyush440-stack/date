import type { RequestHandler } from "express";
import { ZodError, type ZodSchema } from "zod";

export function validateBody<T>(schema: ZodSchema<T>): RequestHandler {
  return (req, res, next) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      req.body = schema.parse(req.body) as unknown;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({ error: "BAD_REQUEST", details: err.flatten() });
      }
      return res.status(400).json({ error: "BAD_REQUEST" });
    }
  };
}

