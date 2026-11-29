import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { createCustomerAtomic, listCustomers, SaleTransactionError } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

const CreateCustomerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(120),
  phone: z.string().trim().max(20).nullable().optional(),
});

export async function GET() {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "read_customers",
    });
    const customers = await listCustomers(ctx.pool);
    return NextResponse.json({ shopName: ctx.shopName, customers });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load customers" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "confirm_sale",
    });

    const body = await req.json().catch(() => null);
    const parsed = CreateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid customer payload" },
        { status: 400 }
      );
    }

    const customer = await createCustomerAtomic(ctx.pool, ctx.userId, {
      name: parsed.data.name,
      phone: parsed.data.phone ?? null,
    });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof SaleTransactionError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
  }
}
