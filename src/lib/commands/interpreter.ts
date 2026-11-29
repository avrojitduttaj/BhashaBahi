import type { CustomerRecord, ProductRecord } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";
import { ParsedCommandSchema } from "@/lib/validation/commands";
import { buildSaleProposal, type SaleProposalResult } from "@/lib/business/sale-calculator";
import { parseVoiceTranscript } from "./parser";

export type InterpretCommandResponse =
  | {
      kind: "sale_proposal";
      proposal: SaleProposalResult;
    }
  | {
      kind: "inventory_answer";
      readOnly: true;
      answer: string;
      matchedProducts: Array<{
        id: string;
        name: string;
        stockQuantity: number;
        unit: string;
        lowStockThreshold: number;
      }>;
    }
  | {
      kind: "repayment_notice";
      readOnly: true;
      message: string;
    }
  | {
      kind: "unsupported";
      message: string;
    };

export function interpretTranscriptForShop(params: {
  transcript: string;
  catalogue: ProductRecord[];
  customers: CustomerRecord[];
  clarifications?: {
    customerId?: string;
    productSelections?: Record<string, string>;
    priceMeanings?: Record<string, "line_total" | "unit_price">;
    overrideUnitPricesPaise?: Record<string, number>;
  };
}): InterpretCommandResponse {
  const rawParsed = parseVoiceTranscript(params.transcript);
  const validated = ParsedCommandSchema.safeParse(rawParsed);

  if (!validated.success) {
    return {
      kind: "unsupported",
      message: "Command samajh nahi aaya. Kripya item, quantity aur customer dobara likhein ya bolein.",
    };
  }

  const cmd = validated.data;

  if (cmd.type === "check_inventory") {
    const q = cmd.productName.toLowerCase();
    const matches = params.catalogue.filter(
      (p) =>
        p.normalizedName.includes(q) ||
        q.includes(p.normalizedName) ||
        p.name.toLowerCase().includes(q)
    );
    if (matches.length === 0) {
      return {
        kind: "inventory_answer",
        readOnly: true,
        answer: `"${cmd.productName}" catalogue mein nahi mila.`,
        matchedProducts: [],
      };
    }
    const summary = matches
      .map((p) => `${p.name}: ${p.stockQuantity} ${p.unit} (${formatINR(p.sellingPricePaise ?? 0)}/${p.unit})`)
      .join(" · ");
    return {
      kind: "inventory_answer",
      readOnly: true,
      answer: `Stock jankari (read-only): ${summary}`,
      matchedProducts: matches.map((m) => ({
        id: m.id,
        name: m.name,
        stockQuantity: m.stockQuantity,
        unit: m.unit,
        lowStockThreshold: m.lowStockThreshold,
      })),
    };
  }

  if (cmd.type === "check_low_stock") {
    const low = params.catalogue.filter((p) => p.stockQuantity <= p.lowStockThreshold);
    return {
      kind: "inventory_answer",
      readOnly: true,
      answer:
        low.length === 0
          ? "Abhi koi bhi product low stock mein nahi hai."
          : `Low stock items: ${low.map((p) => `${p.name} (${p.stockQuantity} ${p.unit})`).join(", ")}`,
      matchedProducts: low.map((m) => ({
        id: m.id,
        name: m.name,
        stockQuantity: m.stockQuantity,
        unit: m.unit,
        lowStockThreshold: m.lowStockThreshold,
      })),
    };
  }

  if (cmd.type === "record_repayment") {
    return {
      kind: "repayment_notice",
      readOnly: true,
      message: `Repayment detected (${cmd.customerName}: ${formatINR(cmd.amountPaise)}). Note: Repayments are recorded separately from sales and never alter stock.`,
    };
  }

  if (cmd.type === "create_sale") {
    const proposal = buildSaleProposal({
      command: cmd,
      catalogue: params.catalogue,
      customers: params.customers,
      clarifications: params.clarifications,
    });
    return { kind: "sale_proposal", proposal };
  }

  return {
    kind: "unsupported",
    message: "Yeh command abhi Round 2 prototype mein supported nahi hai. Kripya sale command bolein.",
  };
}
