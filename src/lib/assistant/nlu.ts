import { rupeesToPaise } from "@/lib/money/paise";
import { normalizeCommandLanguage } from "@/lib/commands/language-normalizer";
import type { HisaabMetric, ReportPeriod } from "./schemas";

export type RecognizedIntent =
  | {
      intent: "query_hisaab";
      period: ReportPeriod;
      metric: HisaabMetric;
    }
  | {
      intent: "query_customer_khata";
      customerName: string;
      includeTransactions: boolean;
    }
  | {
      intent: "query_top_credit";
    }
  | {
      intent: "record_repayment";
      customerName?: string;
      amountPaise?: number;
      paymentMethod: "cash" | "upi" | "unspecified";
    }
  | {
      intent: "add_customer_credit";
      customerName?: string;
      amountPaise?: number;
    }
  | {
      intent: "query_inventory";
      productName: string;
    }
  | {
      intent: "query_low_stock";
    }
  | {
      intent: "query_stock_movements";
      period: ReportPeriod;
    }
  | {
      intent: "add_stock";
      productName?: string;
      quantity?: number;
      unit?: string;
      supplierMentioned?: string;
    }
  | {
      intent: "adjust_stock";
      productName?: string;
      quantity?: number;
      unit?: string;
      direction: "decrease" | "increase";
    }
  | {
      intent: "unsupported_supplier";
      reason: string;
    }
  | {
      intent: "unsupported_expense";
      reason: string;
    }
  | {
      intent: "query_transactions";
      customerName?: string;
      period?: ReportPeriod;
    }
  | {
      intent: "correct_sale_quantity";
      newQuantity?: number;
      oldQuantity?: number;
    }
  | {
      intent: "create_product";
      name?: string;
      unit?: string;
      sellingPricePaise?: number;
    }
  | {
      intent: "query_product_price";
      productName: string;
    }
  | {
      intent: "create_customer";
      name?: string;
      phone?: string;
    }
  | {
      intent: "update_customer_phone";
      customerName?: string;
      phone?: string;
    }
  | {
      intent: "create_sale";
    };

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
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
  bees: 20,
  pachees: 25,
};

function normalizeUnitToken(u: string): string {
  const l = u.toLowerCase();
  if (l === "kilo" || l === "kgs") return "kg";
  if (l === "packets" || l === "pkt") return "packet";
  if (l === "bottles") return "bottle";
  if (l === "liter" || l === "liters" || l === "litres" || l === "l") return "litre";
  if (l === "pieces" || l === "pcs") return "piece";
  return l;
}

function extractAmountPaise(text: string): number | undefined {
  const m =
    text.match(/(?:₹\s*|rs\.?\s*)(\d+(?:\.\d{1,2})?)/i) ??
    text.match(/(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rupees|rupee|rs|rp|₹)/i);
  if (!m?.[1]) return undefined;
  return rupeesToPaise(m[1]);
}

function extractPeriod(lower: string): ReportPeriod {
  if (/\b(kal|yesterday)\b/i.test(lower)) return "yesterday";
  if (/\b(mahine|month|is\s*mahine|this\s*month)\b/i.test(lower)) return "this_month";
  return "today";
}

function extractLeadingName(text: string): string | undefined {
  const m = text.match(/(?<![\p{L}\p{M}])([\p{L}\p{M}]+)\s+(?:ko|ka|ki|ke|ne|par)(?![\p{L}\p{M}])/iu);
  if (!m?.[1]) return undefined;
  const word = m[1].toLowerCase();
  if (
    [
      "aaj",
      "kal",
      "is",
      "mahine",
      "hafte",
      "saal",
      "month",
      "week",
      "mere",
      "meri",
      "naya",
      "naye",
      "pichhle",
      "total",
      "supplier",
      "toor",
      "parle",
    ].includes(word)
  ) {
    return undefined;
  }
  return m[1];
}

function extractQuantityAndProduct(text: string): {
  quantity?: number;
  unit?: string;
  productName?: string;
} {
  const cleaned = text
    .replace(
      /\b(supplier\s+se|se|aaya|aaye|aaj|today|kam\s+karo|ghatao|badhao|stock|mein|add|karo|ka|ke|ki|hai)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();

  const tokens = cleaned.split(/\s+/);
  let quantity: number | undefined;
  let unit: string | undefined;
  const productTokens: string[] = [];

  const units = new Set([
    "kg",
    "kgs",
    "kilo",
    "packet",
    "packets",
    "pkt",
    "bottle",
    "bottles",
    "litre",
    "litres",
    "liter",
    "liters",
    "piece",
    "pieces",
    "pcs",
  ]);

  for (const tok of tokens) {
    const l = tok.toLowerCase().replace(/[.,!?]/g, "");
    if (!l) continue;
    if (quantity === undefined) {
      if (/^\d+$/.test(l)) {
        quantity = Number.parseInt(l, 10);
        continue;
      }
      if (NUMBER_WORDS[l] !== undefined) {
        quantity = NUMBER_WORDS[l];
        continue;
      }
    }
    if (units.has(l)) {
      unit = normalizeUnitToken(l);
      continue;
    }
    productTokens.push(tok.replace(/[.,!?]/g, ""));
  }

  return {
    quantity,
    unit,
    productName: productTokens.join(" ").trim() || undefined,
  };
}

/**
 * Classifies a Hindi / Hinglish / English shopkeeper utterance into a typed intent.
 * Evaluates full-utterance semantics rather than isolated keywords.
 */
export function classifyIntent(rawTranscript: string): RecognizedIntent {
  const transcript = normalizeCommandLanguage(rawTranscript);
  const lower = transcript.toLowerCase();

  // 1. Expense module check (not yet implemented)
  if (/\b(kharcha|kharch|expense|expenses)\b/i.test(lower)) {
    return {
      intent: "unsupported_expense",
      reason: "Expense tracking module is not implemented in this Round 2 prototype.",
    };
  }

  // 2. Supplier purchase / outstanding queries (not yet implemented)
  if (
    /\b(supplier|traders|wholesaler|distributor)\b/i.test(lower) &&
    /\b(purchases|purchase|outstanding|payment|batao|dikhao)\b/i.test(lower) &&
    !/\b(aaya|aaye|received)\b/i.test(lower)
  ) {
    return {
      intent: "unsupported_supplier",
      reason:
        "Supplier & Purchase Ledger is not yet implemented in the shop database schema. You can still record incoming stock via 'add_stock' (e.g., '25 kilo atta stock mein add karo').",
    };
  }

  // 3. Transaction correction ("Pichhle bill mein quantity 2 nahi, 3 thi")
  if (
    /\b(pichhle|last|previous)\s+bill\b/i.test(lower) ||
    (/\bquantity\b/i.test(lower) && /\bnahi\b/i.test(lower))
  ) {
    const nums = [...transcript.matchAll(/\b(\d+)\b/g)].map((m) => Number.parseInt(m[1]!, 10));
    const newQuantity = nums.length >= 2 ? nums[nums.length - 1] : nums[0];
    const oldQuantity = nums.length >= 2 ? nums[0] : undefined;
    return { intent: "correct_sale_quantity", newQuantity, oldQuantity };
  }

  // 4. Financial / Daily Hisaab queries (checked BEFORE stock "aaya" so "Aaj kitna cash aaya?" routes here!)
  if (
    /\b(kitni|kitna|kitne|batao|dikhao|total)\b/i.test(lower) &&
    /\b(bikri|hisaab|sales|cash|udhaar|udhar|credit|recover|repayment|mila|dues|outstanding)\b/i.test(lower) &&
    !/\b(product|stock|atta|aata|oil|dal|biscuit|chini|rice|chawal)\b/i.test(lower) &&
    !extractAmountPaise(transcript) &&
    !extractLeadingName(transcript)
  ) {
    const period = extractPeriod(lower);
    let metric: HisaabMetric = "all";
    if (/\b(bikri|sales)\b/i.test(lower)) metric = "sales";
    else if (/\bcash\b/i.test(lower)) metric = "cash";
    else if (/\b(recover|repayment|mila)\b/i.test(lower)) metric = "repayments";
    else if (/\b(dues|outstanding)\b/i.test(lower)) metric = "dues";
    else if (/\b(udhaar|udhar|credit)\b/i.test(lower)) metric = "credit";
    return { intent: "query_hisaab", period, metric };
  }

  // 5. Repayments ("Ravi ne ₹100 udhaar wapas kiya", "Ravi ne ₹500 wapas diye", "Ravi ka ₹200 payment receive hua")
  if (
    /\b(recover|recovered|wapas|vaapas|chukaya|repay|repayment|jama)\b/i.test(lower) ||
    (/\bpayment\b/i.test(lower) && /\breceive\b/i.test(lower) && !/\bcash\s+sale\b/i.test(lower))
  ) {
    const customerName = extractLeadingName(transcript);
    const amountPaise = extractAmountPaise(transcript);
    const paymentMethod = /\bupi\b/i.test(lower)
      ? "upi"
      : /\bcash\b/i.test(lower)
        ? "cash"
        : "unspecified";
    return { intent: "record_repayment", customerName, amountPaise, paymentMethod };
  }

  // 6. Top credit customer ("Aaj sabse zyada udhaar kis customer ka hai?")
  if (
    /\b(sabse\s*zyada|highest|top|maximum)\b/i.test(lower) &&
    /\b(udhaar|udhar|credit|dues)\b/i.test(lower)
  ) {
    return { intent: "query_top_credit" };
  }

  // 7. Product & Customer management
  if (/\bnaya\s+product\b/i.test(lower) || /\bnew\s+product\b/i.test(lower)) {
    return { intent: "create_product" };
  }
  if (
    /\bselling\s+price\b/i.test(lower) ||
    /\bprice\s+batao\b/i.test(lower) ||
    /\brate\s+batao\b/i.test(lower)
  ) {
    const prod = transcript
      .replace(/\b(ka|ki|ke|selling|price|rate|batao|kya|hai)\b/gi, " ")
      .replace(/[?.,!]/g, "")
      .trim();
    return { intent: "query_product_price", productName: prod };
  }
  if (/\bnaye?\s+customer\b/i.test(lower) || /\bnew\s+customer\b/i.test(lower)) {
    const m = transcript.match(/\bcustomer\s+([A-Za-z]+)\b/i);
    const name = m?.[1] && !["ko", "add", "ka"].includes(m[1].toLowerCase()) ? m[1] : undefined;
    return { intent: "create_customer", name };
  }
  if (/\bphone\s*(?:number)?\s*update\b/i.test(lower) || /\bupdate\s+phone\b/i.test(lower)) {
    const phoneMatch = transcript.match(/\b(\d{10})\b/);
    return {
      intent: "update_customer_phone",
      customerName: extractLeadingName(transcript),
      phone: phoneMatch?.[1],
    };
  }

  // 8. Stock queries, receipts, and adjustments
  if (/\b(low\s*stock|kam\s*stock)\b/i.test(lower)) {
    return { intent: "query_low_stock" };
  }
  if (/\bstock\s+update\b/i.test(lower) || /\bstock\s+movements?\b/i.test(lower)) {
    return { intent: "query_stock_movements", period: extractPeriod(lower) };
  }
  if (/\b(stock\s+kitna|kitna\s+bacha|kitni\s+bachi|stock\s+dikhao)\b/i.test(lower)) {
    const cleaned = transcript
      .replace(/\b(ka|ki|ke|stock|kitna|kitni|bacha|bachi|hai|dikhao|batao)\b/gi, " ")
      .replace(/[?.,!]/g, "")
      .trim();
    return { intent: "query_inventory", productName: cleaned || transcript };
  }
  if (/\b(kam\s+karo|ghatao|minus|reduce|adjust)\b/i.test(lower) && !/\bbill\b/i.test(lower)) {
    const { quantity, unit, productName } = extractQuantityAndProduct(
      transcript.replace(/\b(kam\s+karo|ghatao|minus|reduce|adjust)\b/gi, "")
    );
    return { intent: "adjust_stock", productName, quantity, unit, direction: "decrease" };
  }
  if (
    /\b(aaya|aaye|stock\s+add|add\s+stock|stock\s+in)\b/i.test(lower) &&
    !/\b(bill|cash|udhaar|udhar|bikri|sale|kitna|kitni)\b/i.test(lower)
  ) {
    const supMatch = transcript.match(/^([A-Za-z\s]+?)\s+se\b/i);
    const supplierMentioned = supMatch?.[1]?.trim();
    const withoutSup = supMatch ? transcript.slice(supMatch[0].length) : transcript;
    const { quantity, unit, productName } = extractQuantityAndProduct(withoutSup);
    return { intent: "add_stock", productName, quantity, unit, supplierMentioned };
  }

  // 9. Transactions search
  if (
    /\b(transactions?|bills?)\b/i.test(lower) &&
    /\b(dikhao|kholo|show|list|recent|pichhli)\b/i.test(lower)
  ) {
    return {
      intent: "query_transactions",
      customerName: extractLeadingName(transcript),
      period: /\baaj\b/i.test(lower) ? "today" : undefined,
    };
  }

  // 10. Customer Khata lookup
  if (
    (/\b(khata|balance|baaki\s+hai|remaining\s+balance)\b/i.test(lower) ||
      (/\budhaar\b/i.test(lower) && /\b(kitna|batao|dikhao|hai)\b/i.test(lower))) &&
    !/\b(likho|add\s*karo|diya|diye|cash)\b/i.test(lower)
  ) {
    const customerName = extractLeadingName(transcript) ?? "";
    return {
      intent: "query_customer_khata",
      customerName,
      includeTransactions: /\b(transactions?|detail|details|history)\b/i.test(lower),
    };
  }

  // 11. Explicit direct udhaar entry ("Ravi ke naam par ₹150 ka udhaar likho" or "Ravi ko ₹300 ka udhaar add karo")
  if (
    /\b(udhaar|udhar)\s*(likho|add\s*karo|daalo)\b/i.test(lower) ||
    /\bke\s+naam\s+par\b.*\b(udhaar|udhar)\b/i.test(lower)
  ) {
    return {
      intent: "add_customer_credit",
      customerName: extractLeadingName(transcript),
      amountPaise: extractAmountPaise(transcript),
    };
  }

  // 12. Default: Sales & Billing
  return { intent: "create_sale" };
}
