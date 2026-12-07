import React from "react";
import { BookOpen } from "lucide-react";

export function BrandMark({
  size = "md",
  showTagline = false,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}) {
  const iconBox =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-11 w-11 rounded-xl"
        : "h-9 w-9 rounded-lg";
  const iconSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const titleSize = size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`inline-flex ${iconBox} shrink-0 items-center justify-center bg-[var(--primary)] text-[var(--primary-foreground)] relative`}
      >
        <BookOpen className={iconSize} aria-hidden="true" />
        <span
          className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[var(--accent)] border-2 border-[var(--surface)]"
          aria-hidden="true"
        />
      </span>
      <span className="min-w-0">
        <span className={`block ${titleSize} font-bold tracking-tight text-[var(--foreground)]`}>
          BhashaBahi
        </span>
        {showTagline && (
          <span className="block text-xs text-[var(--text-secondary)]">
            Speak the sale. Know the hisaab.
          </span>
        )}
      </span>
    </span>
  );
}
