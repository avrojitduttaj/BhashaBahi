import { rupeesToPaise } from "@/lib/money/paise";
import { normalizeCommandLanguage } from "./language-normalizer";
import type { ParsedCommand } from "@/lib/validation/commands";

const NUMBER_WORDS: Record<string, number> = {
  ek: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  chhe: 6,
  che: 6,
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
};

const KNOWN_UNITS = new Set([
  "packet",
  "packets",
  "pkt",
  "bottle",
  "bottles",
  "kg",
  "kilo",
  "litre",
  "liter",
  "l",
  "piece",
  "pieces",
  "pcs",
  "box",
  "boxes",
]);

function normalizeUnit(u: string): string {
  const lower = u.toLowerCase();
  if (lower === "packets" || lower === "pkt") return "packet";
  if (lower === "bottles") return "bottle";
  if (lower === "kilo") return "kg";
  if (lower === "liter" || lower === "l") return "litre";
  if (lower === "pieces" || lower === "pcs") return "piece";
  if (lower === "boxes") return "box";
  return lower;
}

function parseQuantityToken(tok: string): number | null {
  const clean = tok.toLowerCase().trim();
  if (/^\d+$/.test(clean)) {
    const n = Number.parseInt(clean, 10);
    return n > 0 ? n : null;
  }
  return NUMBER_WORDS[clean] ?? null;
}

function extractRupeesAmount(clause: string): number | undefined {
  // Match patterns like "120 rupaye", "₹120", "180 rs", "120 ka", "30 rupaye"
  const match =
    clause.match(/(?:₹\s*|rs\.?\s*)(\d+(?:\.\d{1,2})?)/i) ??
    clause.match(/(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rupees|rupee|rs|rp|₹)/i) ??
    clause.match(/(\d+(?:\.\d{1,2})?)\s*(?:ka|ke|ki)\b/i);

  if (!match || !match[1]) return undefined;
  return rupeesToPaise(match[1]);
}

export function parseVoiceTranscript(rawTranscript: string): ParsedCommand {
  const originalTranscript = rawTranscript.trim();
  const transcript = normalizeCommandLanguage(originalTranscript);
  const lower = transcript.toLowerCase();

  // 1. Check read-only inventory query
  if (/\b(kitna|kitni|stock|bacha|bache|available)\b/i.test(lower) && !/\b(diye|diya|becha|sale|cash|udhaar)\b/i.test(lower)) {
    if (/\b(low\s*stock|kam\s*stock)\b/i.test(lower)) {
      return { type: "check_low_stock", transcript: originalTranscript };
    }
    const cleaned = lower
      .replace(/\b(kitna|kitni|stock|bacha|bache|hai|hain|available|check|batao)\b/gi, "")
      .replace(/[?.,!]/g, "")
      .trim();
    return {
      type: "check_inventory",
      transcript: originalTranscript,
      productName: cleaned || transcript,
    };
  }

  // 2. Check repayment (explicitly distinct from sales)
  if (/\b(chukaya|wapas|vaapas|repay|repayment|jama\s*kiya|purana\s*udhaar)\b/i.test(lower)) {
    const custMatch = transcript.match(/^([\p{L}\p{M}]+)\s+ne\b/iu);
    const amountPaise = extractRupeesAmount(transcript) ?? 0;
    if (custMatch?.[1] && amountPaise > 0) {
      return {
        type: "record_repayment",
        transcript: originalTranscript,
        customerName: custMatch[1],
        amountPaise,
      };
    }
  }

  // 3. Parse sale command
  // Extract customer name: "<Name> ko ..." or "<Name> ne ..."
  let customerName: string | undefined;
  const koMatch = transcript.match(/(?<![\p{L}\p{M}])([\p{L}\p{M}]+)\s+ko(?![\p{L}\p{M}])/iu);
  const neMatch = transcript.match(/(?<![\p{L}\p{M}])([\p{L}\p{M}]+)\s+ne(?![\p{L}\p{M}])/iu);
  if (koMatch?.[1]) {
    customerName = koMatch[1];
  } else if (neMatch?.[1]) {
    customerName = neMatch[1];
  }

  // Extract payment details: "<amount> cash" and "baaki udhaar" / "udhaar"
  let cashReceivedPaise: number | undefined;
  let remainderAsCredit = false;

  const cashMatch =
    transcript.match(/(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rs|₹)?\s*cash/i) ??
    transcript.match(/cash\s*(?:₹|rs\.?)?\s*(\d+(?:\.\d{1,2})?)/i);
  if (cashMatch?.[1]) {
    cashReceivedPaise = rupeesToPaise(cashMatch[1]);
  }

  if (/\b(udhaar|udhar|baaki|credit|khata)\b/i.test(lower)) {
    remainderAsCredit = true;
  }

  // Split into sentence/clause segments to extract line items
  // Remove payment clause(s) first so numbers like "100 cash" aren't parsed as items
  const clauses = transcript
    .split(/[.।\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: Array<{
    rawProductText: string;
    quantity: number;
    unit?: string;
    spokenAmountPaise?: number;
    priceMeaning: "line_total" | "unit_price" | "catalogue" | "ambiguous";
  }> = [];

  for (const clause of clauses) {
    // Skip pure payment clauses (e.g. "Ravi ne 100 cash diya, baaki udhaar")
    if (/\b(cash|udhaar|udhar|baaki)\b/i.test(clause) && !/\b(packet|bottle|kg|atta|oil|biscuit|chini|dal|rice|tea)\b/i.test(clause)) {
      continue;
    }

    // Strip leading "<Customer> ko" if present
    const withoutCustomer = clause.replace(/^\s*[\p{L}\p{M}]+\s+ko\s+/iu, "").trim();
    const parts = withoutCustomer.split(",").map((p) => p.trim()).filter(Boolean);

    // Usually part[0] has "<qty> <product> [<unit>] [diye/diya]", part[1] has price e.g. "dono ka total 120 rupaye"
    // Or a single part has "<qty> <product> <price> rupaye ka diya"
    const fullClauseAmount = extractRupeesAmount(withoutCustomer);
    const itemSegment = parts[0] ?? withoutCustomer;

    const tokens = itemSegment
      .replace(/[.,!?]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

    let quantity: number | null = null;
    let unit: string | undefined;
    const productTokens: string[] = [];

    const stopWords = new Set([
      "diye",
      "diya",
      "becha",
      "bechi",
      "becho",
      "de",
      "do", // handled as qty if at start, stopword only after product
      "ka",
      "ke",
      "ki",
      "rupaye",
      "rupees",
      "rs",
      "total",
      "dono",
      "teeno",
      "aur",
      "udhaar",
      "udhar",
      "credit",
      "banao",
      "bill",
      "record",
      "karo",
    ]);

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      const tokLower = tok.toLowerCase();

      if (quantity === null) {
        const q = parseQuantityToken(tok);
        if (q !== null) {
          quantity = q;
          continue;
        }
      }

      if (KNOWN_UNITS.has(tokLower)) {
        unit = normalizeUnit(tokLower);
        continue;
      }

      // Stop if we hit a rupee number inside the single-part clause
      if (/^\d+(?:\.\d{1,2})?$/.test(tokLower) && quantity !== null) {
        break;
      }

      if (stopWords.has(tokLower)) {
        continue;
      }

      productTokens.push(tok);
    }

    const rawProductText = productTokens.join(" ").trim();
    if (!rawProductText) {
      continue;
    }
    const effectiveQuantity = quantity ?? 1;

    let priceMeaning: "line_total" | "unit_price" | "catalogue" | "ambiguous" = "catalogue";
    if (fullClauseAmount !== undefined) {
      if (effectiveQuantity === 1) {
        priceMeaning = "line_total";
      } else if (/\b(total|dono|teeno|sab|milake|mila\s*ke|combined)\b/i.test(withoutCustomer)) {
        priceMeaning = "line_total";
      } else if (/\b(per|each|har\s*ek|ek\s*ka|prati)\b/i.test(withoutCustomer)) {
        priceMeaning = "unit_price";
      } else {
        // Qty > 1 and no qualifier -> ambiguous!
        priceMeaning = "ambiguous";
      }
    }

    items.push({
      rawProductText,
      quantity: effectiveQuantity,
      unit,
      spokenAmountPaise: fullClauseAmount,
      priceMeaning,
    });
  }

  return {
    type: "create_sale",
    transcript: originalTranscript,
    customerName,
    items: items.length > 0 ? items : [{ rawProductText: transcript, quantity: 1, priceMeaning: "catalogue" }],
    cashReceivedPaise,
    remainderAsCredit,
  };
}
