export type VoiceInputStatus =
  | "idle"
  | "permission_request"
  | "listening"
  | "processing"
  | "transcript_ready"
  | "clarification_required"
  | "ready_for_review"
  | "confirming"
  | "success"
  | "error"
  | "unavailable";

export type VoiceSource = "wispr-flow" | "wispr-desktop" | "browser-speech" | "manual";

export interface VoiceTranscript {
  text: string;
  source: VoiceSource;
  receivedAt: string;
}

export interface VoiceProviderStatus {
  wisprFlowApiConfigured: boolean;
  wisprFlowEndpoint: string;
  supportedLanguages: string[];
  note: string;
}
