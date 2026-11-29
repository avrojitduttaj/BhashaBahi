import { NextResponse } from "next/server";
import type { VoiceProviderStatus } from "@/lib/voice/types";

export async function GET() {
  const apiKey = process.env.WISPR_FLOW_API_KEY?.trim();
  const configured = Boolean(apiKey && apiKey.length > 0);

  const status: VoiceProviderStatus = {
    wisprFlowApiConfigured: configured,
    wisprFlowEndpoint: "https://platform-api.wisprflow.ai/api/v1/dash/api",
    supportedLanguages: ["hi", "en"],
    note: configured
      ? "Wispr Flow Voice Interface API is configured on the server."
      : "WISPR_FLOW_API_KEY is not configured. Use Wispr Flow desktop dictation, Browser Speech Recognition, or editable text.",
  };

  return NextResponse.json(status);
}
