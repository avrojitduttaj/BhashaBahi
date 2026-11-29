import { describe, expect, it } from "vitest";
import { interpretTranscriptForShop } from "@/lib/commands/interpreter";
import { parseVoiceTranscript } from "@/lib/commands/parser";
import type { CustomerRecord, ProductRecord } from "@/lib/db/types";
import {
  addPaise,
  formatINR,
  multiplyPaiseByInt,
  rupeesToPaise,
  subtractPaise,
} from "@/lib/money/paise";
import { encodePcm16WavBase64, resampleTo16kHz } from "@/lib/voice/wav-encoder";

const DEMO_PRODUCTS: ProductRecord[] = [
  {
    id: "prod_a_atta",
    name: "Atta (5kg Packet)",
    normalizedName: "atta",
    aliases: ["atta", "aata", "atta packet"],
    unit: "packet",
    sellingPricePaise: 6000,
    stockQuantity: 24,
    lowStockThreshold: 5,
    isActive: true,
  },
  {
    id: "prod_a_oil",
    name: "Cooking Oil (1L)",
    normalizedName: "oil",
    aliases: ["oil", "tel"],
    unit: "bottle",
    sellingPricePaise: 18000,
    stockQuantity: 15,
    lowStockThreshold: 4,
    isActive: true,
  },
  {
    id: "prod_a_biscuit",
    name: "Parle-G Biscuit",
    normalizedName: "biscuit",
    aliases: ["biscuit", "biscuits"],
    unit: "packet",
    sellingPricePaise: 1000,
    stockQuantity: 40,
    lowStockThreshold: 10,
    isActive: true,
  },
];

const DEMO_CUSTOMERS: CustomerRecord[] = [
  {
    id: "cust_a_ravi",
    name: "Ravi",
    normalizedName: "ravi",
    phone: null,
    outstandingBalancePaise: 0,
  },
];

describe("Exact paise monetary arithmetic", () => {
  it("converts rupees to integer paise without floating-point drift", () => {
    expect(rupeesToPaise("120")).toBe(12000);
    expect(rupeesToPaise("19.99")).toBe(1999);
    expect(addPaise(12000, 18000)).toBe(30000);
    expect(subtractPaise(30000, 10000)).toBe(20000);
    expect(multiplyPaiseByInt(6000, 2)).toBe(12000);
  });

  it("formats Indian currency correctly", () => {
    expect(formatINR(30000)).toBe("₹300");
    expect(formatINR(125050)).toBe("₹1,250.50");
    expect(formatINR(125000, { showZeroPaise: true })).toBe("₹1,250.00");
  });
});

describe("Round 2 core voice command parsing & deterministic calculation", () => {
  const SAMPLE =
    "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.";

  it("interprets the canonical Round 2 sample sale accurately", () => {
    const res = interpretTranscriptForShop({
      transcript: SAMPLE,
      catalogue: DEMO_PRODUCTS,
      customers: DEMO_CUSTOMERS,
    });

    expect(res.kind).toBe("sale_proposal");
    if (res.kind !== "sale_proposal") return;

    expect(res.proposal.status).toBe("ready");
    expect(res.proposal.customer?.name).toBe("Ravi");
    expect(res.proposal.items).toHaveLength(2);
    expect(res.proposal.items[0]?.productId).toBe("prod_a_atta");
    expect(res.proposal.items[0]?.quantity).toBe(2);
    expect(res.proposal.items[0]?.lineTotalPaise).toBe(12000);
    expect(res.proposal.items[1]?.productId).toBe("prod_a_oil");
    expect(res.proposal.items[1]?.quantity).toBe(1);
    expect(res.proposal.items[1]?.lineTotalPaise).toBe(18000);
    expect(res.proposal.billTotalPaise).toBe(30000);
    expect(res.proposal.cashReceivedPaise).toBe(10000);
    expect(res.proposal.creditCreatedPaise).toBe(20000);
  });

  it("requests clarification on ambiguous price (Teen biscuit packet, 30 rupaye)", () => {
    const res = interpretTranscriptForShop({
      transcript: "Teen biscuit packet, 30 rupaye.",
      catalogue: DEMO_PRODUCTS,
      customers: DEMO_CUSTOMERS,
    });

    expect(res.kind).toBe("sale_proposal");
    if (res.kind !== "sale_proposal") return;

    expect(res.proposal.status).toBe("needs_clarification");
    expect(res.proposal.clarifications[0]?.kind).toBe("price_meaning");
  });

  it("resolves ambiguous price when user clarifies unit_price vs line_total", () => {
    const res = interpretTranscriptForShop({
      transcript: "Teen biscuit packet, 30 rupaye.",
      catalogue: DEMO_PRODUCTS,
      customers: DEMO_CUSTOMERS,
      clarifications: {
        priceMeanings: { item_0: "line_total" },
      },
    });

    expect(res.kind).toBe("sale_proposal");
    if (res.kind !== "sale_proposal") return;

    expect(res.proposal.status).toBe("ready");
    expect(res.proposal.billTotalPaise).toBe(3000);
  });

  it("requests clarification when multiple customers share a name", () => {
    const twoRavis: CustomerRecord[] = [
      { id: "c1", name: "Ravi Kumar", normalizedName: "ravi kumar", phone: null, outstandingBalancePaise: 0 },
      { id: "c2", name: "Ravi Verma", normalizedName: "ravi verma", phone: null, outstandingBalancePaise: 0 },
    ];
    const res = interpretTranscriptForShop({
      transcript: "Ravi ko ek oil 180 rupaye ka diya.",
      catalogue: DEMO_PRODUCTS,
      customers: twoRavis,
    });

    expect(res.kind).toBe("sale_proposal");
    if (res.kind !== "sale_proposal") return;

    expect(res.proposal.status).toBe("needs_clarification");
    expect(res.proposal.clarifications[0]?.kind).toBe("customer");
  });

  it("keeps inventory queries read-only", () => {
    const res = interpretTranscriptForShop({
      transcript: "Atta kitna bacha hai?",
      catalogue: DEMO_PRODUCTS,
      customers: DEMO_CUSTOMERS,
    });
    expect(res.kind).toBe("inventory_answer");
    if (res.kind !== "inventory_answer") return;
    expect(res.readOnly).toBe(true);
    expect(res.matchedProducts[0]?.stockQuantity).toBe(24);
  });

  it("does not classify repayments as sales", () => {
    const parsed = parseVoiceTranscript("Ravi ne 200 rupaye purana udhaar chukaya.");
    expect(parsed.type).toBe("record_repayment");
  });
});

describe("Wispr Flow 16kHz PCM WAV encoder", () => {
  it("produces valid RIFF/WAVE header and resamples cleanly", () => {
    const input = new Float32Array(4800).fill(0.25);
    const resampled = resampleTo16kHz(input, 48000);
    expect(resampled.length).toBe(1600);
    const b64 = encodePcm16WavBase64(resampled, 16000);
    const decoded = Buffer.from(b64, "base64");
    expect(decoded.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(decoded.subarray(8, 12).toString("ascii")).toBe("WAVE");
  });
});
