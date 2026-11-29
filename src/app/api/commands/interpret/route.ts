import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { interpretTranscriptForShop } from "@/lib/commands/interpreter";
import { listCustomers, listProducts } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import { InterpretRequestSchema } from "@/lib/validation/commands";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "interpret_command",
    });

    const body = await req.json().catch(() => null);
    const parsed = InterpretRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid command request" },
        { status: 400 }
      );
    }

    const [catalogue, customers] = await Promise.all([
      listProducts(ctx.pool),
      listCustomers(ctx.pool),
    ]);

    const result = interpretTranscriptForShop({
      transcript: parsed.data.transcript,
      catalogue,
      customers,
      clarifications: parsed.data.clarifications,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to interpret command" }, { status: 500 });
  }
}
