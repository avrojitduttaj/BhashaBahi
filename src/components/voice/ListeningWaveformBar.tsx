"use client";

import React from "react";
import { MicOff } from "lucide-react";

const WAVE_HEIGHTS = [18, 28, 36, 22, 34, 40, 26, 32, 20, 30, 24, 16];

/**
 * High-contrast Ink Charcoal (#1C1917) listening bar with glowing
 * Marigold Saffron (#D97706) & Emerald (#15803D) audio waveform.
 */
export function ListeningWaveformBar({
  label = "Listening… Speak in Hindi, Hinglish, or English",
  onStop,
}: {
  label?: string;
  onStop: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl bg-[#1C1917] text-[#FAFAF9] px-4 py-3.5 shadow-lg border border-[#D97706]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {/* Glowing Amber / Emerald Audio Waveform */}
        <div
          aria-hidden="true"
          className="flex items-center gap-1 h-9 px-2.5 rounded-lg bg-[#292524] border border-[#D97706]/40 shadow-[0_0_16px_rgba(217,119,6,0.35)] shrink-0"
        >
          {WAVE_HEIGHTS.map((h, idx) => (
            <span
              key={idx}
              className={`waveform-bar w-1 rounded-full ${
                idx % 3 === 1
                  ? "bg-[#34D399] shadow-[0_0_8px_rgba(21,128,61,0.75)]"
                  : "bg-[#F59E0B] shadow-[0_0_8px_rgba(217,119,6,0.85)]"
              }`}
              style={{
                height: `${h}px`,
                animationDelay: `${(idx % 5) * 0.12}s`,
              }}
            />
          ))}
        </div>

        <div className="min-w-0">
          <div className="text-sm font-bold text-[#FAFAF9] truncate">{label}</div>
          <div className="text-xs text-[#D6D3D1]">
            Audio is transcribed to an editable draft first — nothing saves automatically.
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onStop}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white px-4 py-2.5 text-sm font-semibold min-h-[44px] shrink-0"
      >
        <MicOff className="h-4 w-4" aria-hidden="true" />
        <span>Stop Listening</span>
      </button>
    </div>
  );
}
