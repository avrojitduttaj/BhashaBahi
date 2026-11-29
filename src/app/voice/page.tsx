"use client";

import React from "react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import { VoiceCounterClient } from "@/components/voice/VoiceCounterClient";

export default function VoicePage() {
  return (
    <AuthenticatedPageShell>
      {() => <VoiceCounterClient />}
    </AuthenticatedPageShell>
  );
}
