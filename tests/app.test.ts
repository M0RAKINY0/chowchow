import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API foundation", () => {
  it("returns a healthy liveness response", async () => {
    const response = await request(createApp()).get("/health/live");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("reports healthy and degraded readiness based on dependencies", async () => {
    vi.spyOn(prisma, "$queryRaw").mockResolvedValueOnce([{ "?column?": 1 }]);
    const okResponse = await request(createApp()).get("/health/ready");
    expect(okResponse.status).toBe(200);
    expect(okResponse.body).toEqual({
      status: "ok",
      checks: { database: "ok", redis: "ok" },
    });

    vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(new Error("db down"));
    const degradedResponse = await request(createApp()).get("/health/ready");
    expect(degradedResponse.status).toBe(503);
    expect(degradedResponse.body).toEqual({
      status: "degraded",
      checks: { database: "error", redis: "ok" },
    });
  });

  it("sanitizes oversized or invalid x-request-id headers", async () => {
    const oversized = "a".repeat(200);
    const response = await request(createApp())
      .get("/health/live")
      .set("x-request-id", oversized);

    expect(response.status).toBe(200);
    expect(response.headers["x-request-id"]).not.toBe(oversized);
    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it("returns the standard error envelope for unknown routes", async () => {
    const response = await request(createApp()).get("/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      code: "NOT_FOUND",
      message: "Route not found",
    });
    expect(response.body.error.requestId).toEqual(expect.any(String));
  });
});
