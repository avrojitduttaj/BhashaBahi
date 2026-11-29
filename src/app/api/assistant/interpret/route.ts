import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { routeAssistantInterpret } from "@/lib/assistant/router";
import { AssistantInterpretRequestSchema } from "@/lib/assistant/schemas";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "interpret_command",
    });

    const body = await req.json().catch(() => null);
    const parsed = AssistantInterpretRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid assistant request" },
        { status: 400 }
      );
    }

    const result = await routeAssistantInterpret(ctx.pool, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to process voice command" }, { status: 500 });
  }
}
