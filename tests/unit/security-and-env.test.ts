import { afterEach, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { checkRateLimit, isSameOriginRequest } from "@/lib/auth/security";
import { isDemoAuthAllowed, validateEnvironmentConfig } from "@/lib/config/env";

describe("Security, Password, Rate Limit & Environment Validation", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("hashes and verifies passwords with scrypt timing-safe comparison", () => {
    const hash = hashPassword("demo-ramesh-2026");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPassword("demo-ramesh-2026", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);
    expect(verifyPassword("demo-ramesh-2026", null)).toBe(false);
  });

  it("fails closed in production when SESSION_SECRET or CONTROL_DATABASE_URL is missing", () => {
    process.env = { ...origEnv, NODE_ENV: "production", APP_ENV: "production" };
    delete process.env.SESSION_SECRET;
    delete process.env.CONTROL_DATABASE_URL;

    const res = validateEnvironmentConfig();
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(2);
    expect(isDemoAuthAllowed()).toBe(false);
  });

  it("passes production validation when strong secrets and PostgreSQL URL are set", () => {
    process.env = {
      ...origEnv,
      NODE_ENV: "production",
      APP_ENV: "production",
      DATABASE_ROUTER_MODE: "database-per-shop",
      CONTROL_DATABASE_URL: "postgresql://control:strongpass@db.internal:5432/bhashabahi_control",
      SESSION_SECRET: "a-very-long-random-production-secret-at-least-32-chars",
    };

    const res = validateEnvironmentConfig();
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(isDemoAuthAllowed()).toBe(false);
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test_rate_${Date.now()}`;
    expect(checkRateLimit({ key, maxRequests: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, maxRequests: 2, windowMs: 60_000 }).allowed).toBe(true);
    const third = checkRateLimit({ key, maxRequests: 2, windowMs: 60_000 });
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it("validates same-origin requests for CSRF protection", () => {
    const sameOriginReq = new Request("http://localhost:3000/api/sales/confirm", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
    });
    expect(isSameOriginRequest(sameOriginReq)).toBe(true);

    const crossOriginReq = new Request("http://localhost:3000/api/sales/confirm", {
      method: "POST",
      headers: {
        origin: "https://evil.example.com",
        host: "localhost:3000",
      },
    });
    expect(isSameOriginRequest(crossOriginReq)).toBe(false);
  });
});
