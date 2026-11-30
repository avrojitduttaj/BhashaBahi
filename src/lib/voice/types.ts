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

export type VoiceSource = "wispr-desktop" | "browser-speech" | "manual";

export interface VoiceTranscript {
  text: string;
  source: VoiceSource;
  receivedAt: string;
}
