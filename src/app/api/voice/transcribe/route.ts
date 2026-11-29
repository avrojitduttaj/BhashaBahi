import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

const TranscribeRequestSchema = z.object({
  audioBase64: z.string().min(64).max(10_000_000),
  language: z.array(z.string()).default(["hi", "en"]),
});

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const rate = checkRateLimit({
    key: `voice_transcribe:${getClientIp(req)}`,
    maxRequests: 30,
    windowMs: 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many transcription requests." }, { status: 429 });
  }

  try {
    const session = await getServerSession();
    await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "interpret_command",
    });

    const apiKey = process.env.WISPR_FLOW_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "Wispr Flow API key is not configured on the server.",
          code: "WISPR_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = TranscribeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid audio payload. Expected 16 kHz mono 16-bit PCM WAV base64." },
        { status: 400 }
      );
    }

    const endpoint =
      process.env.WISPR_FLOW_API_URL?.trim() || "https://platform-api.wisprflow.ai/api/v1/dash/api";

    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        audio: parsed.data.audioBase64,
        language: parsed.data.language,
        context: {
          app: {
            name: "BhashaBahi",
            type: "other",
          },
          dictionary_context: [
            "atta",
            "oil",
            "biscuit",
            "chini",
            "dal",
            "packet",
            "bottle",
            "rupaye",
            "udhaar",
            "cash",
            "baaki",
            "khata",
            "hisaab",
            "Ravi",
            "Suresh",
            "Meena",
          ],
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: `Wispr Flow provider returned status ${upstream.status}.`,
          code: "WISPR_UPSTREAM_ERROR",
        },
        { status: 502 }
      );
    }

    const data = (await upstream.json()) as { text?: string; transcript?: string };
    const text = (data.text ?? data.transcript ?? "").trim();

    if (!text) {
      return NextResponse.json(
        { error: "Speech could not be recognized. Please speak again or edit the text.", code: "EMPTY_TRANSCRIPT" },
        { status: 422 }
      );
    }

    return NextResponse.json({
      text,
      source: "wispr-flow",
      receivedAt: new Date().toISOString(),
    });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Voice transcription failed. Please use browser speech or text input." },
      { status: 500 }
    );
  }
}
