import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  getServerSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { getControlStore } from "@/lib/db/control";

const DemoLoginSchema = z.object({
  profile: z.enum(["sharma_kirana", "gupta_provision"]),
});

const DEMO_PROFILES = {
  sharma_kirana: { userId: "user_ramesh", shopId: "shop_a" },
  gupta_provision: { userId: "user_anita", shopId: "shop_b" },
} as const;

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  try {
    const control = getControlStore();
    const user = await control.getUserById(session.userId);
    const shop = await control.getShopById(session.shopId);
    const membership = await control.getMembership(session.userId, session.shopId);

    if (!user || !shop || !membership || membership.revokedAt !== null) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    return NextResponse.json({
      authenticated: true,
      user: { id: user.id, displayName: user.displayName },
      shop: { id: shop.id, name: shop.name, role: membership.role },
    });
  } catch {
    return NextResponse.json({ authenticated: false, error: "Control database unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = DemoLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile selection" }, { status: 400 });
  }

  const target = DEMO_PROFILES[parsed.data.profile];
  try {
    const control = getControlStore();
    const membership = await control.getMembership(target.userId, target.shopId);
    const shop = await control.getShopById(target.shopId);
    const user = await control.getUserById(target.userId);

    if (!membership || membership.revokedAt !== null || !shop || !user) {
      return NextResponse.json({ error: "Demo shop membership not found" }, { status: 404 });
    }

    const token = createSessionToken({ userId: target.userId, shopId: target.shopId });
    const res = NextResponse.json({
      authenticated: true,
      user: { id: user.id, displayName: user.displayName },
      shop: { id: shop.id, name: shop.name, role: membership.role },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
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

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
