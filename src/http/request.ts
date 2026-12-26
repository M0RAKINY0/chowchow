import type { Request } from "express";
import { AppError } from "../errors.js";

export type RequestMetadata = {
  ipAddress: string | undefined;
  userAgent: string | undefined;
};

export function parseSchema<T>(
  result:
    | { success: true; data: T }
    | { success: false; error: { flatten: () => unknown } },
): T {
  if (!result.success) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Request validation failed",
      result.error.flatten(),
    );
  }
  return result.data;
}

export function getRequestMetadata(request: Request): RequestMetadata {
  return {
    ipAddress: request.ip,
    userAgent: request.get("user-agent") ?? undefined,
  };
}
