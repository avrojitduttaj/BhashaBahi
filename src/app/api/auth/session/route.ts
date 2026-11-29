import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth/password";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/auth/security";
import {
  createSessionToken,
  getServerSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { isCookieSecure, isDemoAuthAllowed } from "@/lib/config/env";
import { getControlStore } from "@/lib/db/control";

const DemoLoginSchema = z.object({
  profile: z.enum(["sharma_kirana", "gupta_provision"]),
});

const CredentialsLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  shopId: z.string().min(1).optional(),
});

const DEMO_PROFILES = {
  sharma_kirana: { userId: "user_ramesh", shopId: "shop_a" },
  gupta_provision: { userId: "user_anita", shopId: "shop_b" },
} as const;

export async function GET() {
  const demoAuthAllowed = isDemoAuthAllowed();
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, demoAuthAllowed }, { status: 200 });
  }

  try {
    const control = getControlStore();
    const user = await control.getUserById(session.userId);
    const shop = await control.getShopById(session.shopId);
    const membership = await control.getMembership(session.userId, session.shopId);

    if (
      !user ||
      !user.isActive ||
      !shop ||
      shop.status !== "active" ||
      !membership ||
      membership.revokedAt !== null
    ) {
      return NextResponse.json({ authenticated: false, demoAuthAllowed }, { status: 200 });
    }

    return NextResponse.json({
      authenticated: true,
      demoAuthAllowed,
      user: { id: user.id, displayName: user.displayName, email: user.email },
      shop: { id: shop.id, name: shop.name, role: membership.role },
    });
  } catch {
    return NextResponse.json(
      { authenticated: false, demoAuthAllowed, error: "Control database unavailable" },
      { status: 503 }
    );
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit({
    key: `auth_login:${ip}`,
    maxRequests: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const demoParsed = DemoLoginSchema.safeParse(body);
  const credParsed = CredentialsLoginSchema.safeParse(body);
  const requestId = crypto.randomUUID();

  try {
    const control = getControlStore();

    let targetUserId: string;
    let targetShopId: string;

    if (demoParsed.success) {
      if (!isDemoAuthAllowed()) {
        await control.recordAudit({
          requestId,
          action: "auth_demo_login",
          outcome: "denied",
          detail: "Demo login attempted when disabled",
        });
        return NextResponse.json(
          { error: "Passwordless demo login is disabled in production.", code: "DEMO_AUTH_DISABLED" },
          { status: 403 }
        );
      }
      const target = DEMO_PROFILES[demoParsed.data.profile];
      targetUserId = target.userId;
      targetShopId = target.shopId;
    } else if (credParsed.success) {
      if (!control.getUserWithPasswordByEmail) {
        return NextResponse.json({ error: "Credential login unavailable" }, { status: 500 });
      }
      const userRecord = await control.getUserWithPasswordByEmail(credParsed.data.email);
      if (!userRecord || !userRecord.isActive || !verifyPassword(credParsed.data.password, userRecord.passwordHash)) {
        await control.recordAudit({
          requestId,
          userId: userRecord?.id ?? null,
          action: "auth_login",
          outcome: "denied",
          detail: "Invalid email or password",
        });
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
      }

      const shops = await control.listUserShops(userRecord.id);
      if (shops.length === 0) {
        return NextResponse.json({ error: "No active shop membership found for this user" }, { status: 403 });
      }
      const chosen = credParsed.data.shopId
        ? shops.find((s) => s.shop.id === credParsed.data.shopId)
        : shops[0];
      if (!chosen) {
        return NextResponse.json({ error: "Forbidden: no membership for requested shop" }, { status: 403 });
      }

      targetUserId = userRecord.id;
      targetShopId = chosen.shop.id;
    } else {
      return NextResponse.json({ error: "Invalid login payload" }, { status: 400 });
    }

    const [user, shop, membership] = await Promise.all([
      control.getUserById(targetUserId),
      control.getShopById(targetShopId),
      control.getMembership(targetUserId, targetShopId),
    ]);

    if (
      !user ||
      !user.isActive ||
      !shop ||
      shop.status !== "active" ||
      !membership ||
      membership.revokedAt !== null
    ) {
      await control.recordAudit({
        requestId,
        userId: targetUserId,
        shopId: targetShopId,
        action: "auth_login",
        outcome: "denied",
        detail: "Inactive user/shop or revoked membership",
      });
      return NextResponse.json({ error: "Account or shop membership unavailable" }, { status: 403 });
    }

    const token = createSessionToken({ userId: user.id, shopId: shop.id });
    await control.recordAudit({
      requestId,
      userId: user.id,
      shopId: shop.id,
      action: "auth_login",
      outcome: "allowed",
    });

    const res = NextResponse.json({
      authenticated: true,
      demoAuthAllowed: isDemoAuthAllowed(),
      user: { id: user.id, displayName: user.displayName, email: user.email },
      shop: { id: shop.id, name: shop.name, role: membership.role },
    });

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
      { error: "Control database unavailable. Ensure PostgreSQL is running." },
      { status: 503 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    maxAge: 0,
  });
  return res;
}
