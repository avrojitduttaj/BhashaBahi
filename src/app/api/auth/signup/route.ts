import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/auth/security";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { getPlanByKey, TRIAL_DAYS } from "@/lib/billing/plans";
import { isCookieSecure } from "@/lib/config/env";
import { getControlPool } from "@/lib/db/control";

const SignupSchema = z.object({
  ownerName: z.string().trim().min(2, "Owner name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  shopName: z.string().trim().min(2, "Shop name must be at least 2 characters").max(120),
  planKey: z.enum(["starter", "plus"]).default("starter"),
});

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "shop"}-${suffix}`;
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit({
    key: `auth_signup:${ip}`,
    maxRequests: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid signup details." },
      { status: 400 }
    );
  }

  const plan = getPlanByKey(parsed.data.planKey);
  if (!plan) {
    return NextResponse.json({ error: "Invalid plan selected." }, { status: 400 });
  }

  const userId = `usr_${crypto.randomBytes(6).toString("hex")}`;
  const shopId = `shop_${crypto.randomBytes(6).toString("hex")}`;
  const memId = `mem_${crypto.randomBytes(6).toString("hex")}`;
  const subId = `sub_${crypto.randomBytes(6).toString("hex")}`;
  const secretEnvKey = `SHOP_DB_SECRET_${shopId.replace(/[^a-zA-Z0-9_]/g, "_").toUpperCase()}`;
  const slug = toSlug(parsed.data.shopName);
  const passwordHash = hashPassword(parsed.data.password);

  try {
    const pool = getControlPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const existingUser = await client.query(
        `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
        [parsed.data.email]
      );
      if (existingUser.rows.length > 0) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "An account with this email already exists. Please sign in instead." },
          { status: 409 }
        );
      }

      await client.query(
        `INSERT INTO users (id, email, display_name, password_hash, is_active)
         VALUES ($1, $2, $3, $4, TRUE)`,
        [userId, parsed.data.email.toLowerCase(), parsed.data.ownerName, passwordHash]
      );

      // Shop starts as 'provisioning' until its dedicated tenant DB is assigned/migrated
      await client.query(
        `INSERT INTO shops (id, slug, name, status)
         VALUES ($1, $2, $3, 'provisioning')`,
        [shopId, slug, parsed.data.shopName]
      );

      await client.query(
        `INSERT INTO shop_memberships (id, user_id, shop_id, role)
         VALUES ($1, $2, $3, 'owner')`,
        [memId, userId, shopId]
      );

      await client.query(
        `INSERT INTO shop_db_assignments (shop_id, db_name, secret_ref, migration_version, provisioning_status)
         VALUES ($1, $2, $3, 1, 'pending')`,
        [shopId, `bhashabahi_${shopId}`, `env:${secretEnvKey}`]
      );

      await client.query(
        `INSERT INTO subscriptions (id, shop_id, plan_key, status, trial_starts_at, trial_ends_at, provider)
         VALUES ($1, $2, $3, 'trialing', NOW(), NOW() + ($4 || ' days')::INTERVAL, 'none')`,
        [subId, shopId, plan.key, String(TRIAL_DAYS)]
      );

      await client.query(
        `INSERT INTO platform_audit_logs (request_id, user_id, shop_id, action, outcome, detail)
         VALUES ($1, $2, $3, 'shop_signup_trial', 'allowed', $4)`,
        [crypto.randomUUID(), userId, shopId, `Started ${TRIAL_DAYS}-day trial on plan ${plan.key}`]
      );

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }

    const token = createSessionToken({ userId, shopId });
    const res = NextResponse.json(
      {
        created: true,
        userId,
        shopId,
        planKey: plan.key,
        trialDays: TRIAL_DAYS,
        provisioningStatus: "pending",
        message:
          "Your shop account and 30-day free trial are created. Database provisioning must be completed by the platform operator before recording live sales.",
      },
      { status: 201 }
    );

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isCookieSecure(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json(
      {
        error:
          "Control database is unavailable. Ensure PostgreSQL is running and migrations are applied.",
      },
      { status: 503 }
    );
  }
}
