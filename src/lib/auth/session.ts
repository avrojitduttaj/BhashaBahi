import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isProductionDeployment } from "@/lib/config/env";

export const SESSION_COOKIE_NAME = "bhashabahi_session";

export interface SessionPayload {
  userId: string;
  shopId: string;
  exp: number;
}

// Ephemeral fallback secret ONLY for local development/testing when SESSION_SECRET is unset.
// In production (APP_ENV=production & NODE_ENV=production), missing/weak SESSION_SECRET fails closed.
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString("hex");

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (isProductionDeployment()) {
    if (!configured || configured.length < 32 || configured.includes("local-docker-dev-only")) {
      throw new Error("SESSION_SECRET must be configured with at least 32 random characters in production.");
    }
    return configured;
  }
  if (configured && configured.length >= 16) {
    return configured;
  }
  return EPHEMERAL_DEV_SECRET;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(data: string): string {
  return crypto.createHmac("sha256", getSigningSecret()).update(data).digest("base64url");
}

export function createSessionToken(payload: Omit<SessionPayload, "exp">, ttlSeconds = 86400 * 7): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(full));
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = sign(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!parsed.userId || !parsed.shopId || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Reads the verified session cookie.
 * If no cookie is present in local/demo mode, returns null so callers can decide
 * whether to require login or use the explicit demo session initializer.
 */
export async function getServerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}
