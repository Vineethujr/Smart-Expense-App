import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import multer from "multer";

export class AppError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function paramId(req: Request, key = "id"): string {
  const val = req.params[key];
  return Array.isArray(val) ? val[0] : String(val ?? "");
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      details: err.errors.map((e) => ({ path: e.path.join("."), message: e.message })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }

  const prismaErr = err as { code?: string };
  if (prismaErr?.code === "P2002") {
    res.status(409).json({ error: "Resource already exists" });
    return;
  }
  if (prismaErr?.code === "P2025") {
    res.status(404).json({ error: "Resource not found" });
    return;
  }

  if (process.env.NODE_ENV !== "test") {
    console.error(err);
  }
  res.status(500).json({ error: "Internal server error" });
}
