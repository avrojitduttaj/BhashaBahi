import type { CustomerRecord, ProductRecord } from "@/lib/db/types";
import { addPaise, multiplyPaiseByInt, subtractPaise, sumPaise } from "@/lib/money/paise";
import type { CreateSaleCommand } from "@/lib/validation/commands";

export interface ClarificationQuestion {
  id: string;
  kind: "customer" | "product" | "price_meaning" | "missing_price" | "stock";
  prompt: string;
  targetKey: string;
  options?: Array<{ value: string; label: string }>;
}

export interface ProposedSaleLine {
  itemKey: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  pricingMode: "line_total" | "unit_price" | "catalogue";
  unitPricePaise: number | null;
  lineTotalPaise: number;
  availableStock: number;
}

export interface SaleProposalResult {
  status: "ready" | "needs_clarification";
  transcript: string;
  customer: {
    id: string;
    name: string;
    currentBalancePaise: number;
  } | null;
  items: ProposedSaleLine[];
  billTotalPaise: number;
  cashReceivedPaise: number;
  creditCreatedPaise: number;
  clarifications: ClarificationQuestion[];
  warnings: string[];
}

function matchProducts(rawText: string, catalogue: ProductRecord[]): ProductRecord[] {
  const query = rawText.toLowerCase().trim();
  const exact = catalogue.filter(
    (p) =>
      p.normalizedName === query ||
      p.name.toLowerCase() === query ||
      p.aliases.some((a) => a.toLowerCase() === query)
  );
  if (exact.length > 0) return exact;

  return catalogue.filter(
    (p) =>
      p.normalizedName.includes(query) ||
      query.includes(p.normalizedName) ||
      p.name.toLowerCase().includes(query) ||
      p.aliases.some((a) => query.includes(a.toLowerCase()) || a.toLowerCase().includes(query))
  );
}

function matchCustomers(name: string, customers: CustomerRecord[]): CustomerRecord[] {
  const query = name.toLowerCase().trim();
  const exact = customers.filter((c) => c.normalizedName === query || c.name.toLowerCase() === query);
  if (exact.length > 0) return exact;
  return customers.filter((c) => c.normalizedName.includes(query) || c.name.toLowerCase().includes(query));
}

export function buildSaleProposal(params: {
  command: CreateSaleCommand;
  catalogue: ProductRecord[];
  customers: CustomerRecord[];
  clarifications?: {
    customerId?: string;
    productSelections?: Record<string, string>;
    priceMeanings?: Record<string, "line_total" | "unit_price">;
    overrideUnitPricesPaise?: Record<string, number>;
  };
}): SaleProposalResult {
  const { command, catalogue, customers, clarifications } = params;
  const questions: ClarificationQuestion[] = [];
  const warnings: string[] = [];

  // 1. Resolve customer
  let resolvedCustomer: CustomerRecord | null = null;
  if (clarifications?.customerId) {
    resolvedCustomer = customers.find((c) => c.id === clarifications.customerId) ?? null;
  } else if (command.customerName) {
    const matches = matchCustomers(command.customerName, customers);
    if (matches.length === 1) {
      resolvedCustomer = matches[0]!;
    } else if (matches.length > 1) {
      questions.push({
        id: "clarify_customer",
        kind: "customer",
        targetKey: "customerId",
        prompt: `${command.customerName} naam ke ${matches.length} customers hain. Kaunse ${command.customerName}?`,
        options: matches.map((m) => ({ value: m.id, label: m.name })),
      });
    } else {
      questions.push({
        id: "clarify_customer_unknown",
        kind: "customer",
        targetKey: "customerId",
        prompt: `"${command.customerName}" customer list mein nahi mila. Neeche se customer chunein:`,
        options: customers.map((c) => ({ value: c.id, label: c.name })),
      });
    }
  }

  // 2. Resolve products & line totals
  const resolvedLines: ProposedSaleLine[] = [];

  command.items.forEach((item, index) => {
    const itemKey = `item_${index}`;
    const selectedProductId = clarifications?.productSelections?.[itemKey];
    let product: ProductRecord | undefined;

    if (selectedProductId) {
      product = catalogue.find((p) => p.id === selectedProductId);
    } else {
      const matches = matchProducts(item.rawProductText, catalogue);
      if (matches.length === 1) {
        product = matches[0];
      } else if (matches.length > 1) {
        questions.push({
          id: `clarify_prod_${itemKey}`,
          kind: "product",
          targetKey: itemKey,
          prompt: `Aapke paas "${item.rawProductText}" ke ${matches.length} products hain. Kaunsa wala?`,
          options: matches.map((m) => ({ value: m.id, label: `${m.name} (${m.unit})` })),
        });
        return;
      } else {
        questions.push({
          id: `clarify_prod_unknown_${itemKey}`,
          kind: "product",
          targetKey: itemKey,
          prompt: `Product "${item.rawProductText}" catalogue mein nahi mila. Kaunsa product chunein?`,
          options: catalogue.map((p) => ({ value: p.id, label: `${p.name} (${p.unit})` })),
        });
        return;
      }
    }

    if (!product) return;

    // Check stock availability
    if (product.stockQuantity < item.quantity) {
      warnings.push(
        `${product.name} ka stock kam hai (available: ${product.stockQuantity} ${product.unit}, maanga: ${item.quantity} ${product.unit}).`
      );
      questions.push({
        id: `clarify_stock_${itemKey}`,
        kind: "stock",
        targetKey: itemKey,
        prompt: `${product.name} ka sirf ${product.stockQuantity} ${product.unit} stock bacha hai. Quantity kam karein ya transcript badlein.`,
      });
    }

    // Determine price meaning & line total deterministically
    const clarifiedMeaning = clarifications?.priceMeanings?.[itemKey];
    const effectiveMeaning = clarifiedMeaning ?? item.priceMeaning;

    if (effectiveMeaning === "ambiguous" && item.spokenAmountPaise !== undefined) {
      const rupees = item.spokenAmountPaise / 100;
      questions.push({
        id: `clarify_price_${itemKey}`,
        kind: "price_meaning",
        targetKey: itemKey,
        prompt: `₹${rupees} sabhi ${item.quantity} ${product.unit} ${product.name} ka total hai ya ek ${product.unit} ka rate?`,
        options: [
          { value: "line_total", label: `Sabhi ${item.quantity} ${product.unit} ka total ₹${rupees}` },
          { value: "unit_price", label: `Ek ${product.unit} ka ₹${rupees} (Total ₹${rupees * item.quantity})` },
        ],
      });
      return;
    }

    let pricingMode: "line_total" | "unit_price" | "catalogue";
    let unitPricePaise: number | null = null;
    let lineTotalPaise = 0;

    if (effectiveMeaning === "line_total" && item.spokenAmountPaise !== undefined) {
      pricingMode = "line_total";
      lineTotalPaise = item.spokenAmountPaise;
      unitPricePaise = lineTotalPaise % item.quantity === 0 ? lineTotalPaise / item.quantity : null;
    } else if (effectiveMeaning === "unit_price" && item.spokenAmountPaise !== undefined) {
      pricingMode = "unit_price";
      unitPricePaise = item.spokenAmountPaise;
      lineTotalPaise = multiplyPaiseByInt(unitPricePaise, item.quantity);
    } else {
      const overridePrice = clarifications?.overrideUnitPricesPaise?.[itemKey];
      const cataloguePrice = overridePrice ?? product.sellingPricePaise;
      if (cataloguePrice === null || cataloguePrice === undefined) {
        questions.push({
          id: `clarify_missing_price_${itemKey}`,
          kind: "missing_price",
          targetKey: itemKey,
          prompt: `${product.name} ki selling price set nahi hai. Rate batayein.`,
        });
        return;
      }
      pricingMode = "catalogue";
      unitPricePaise = cataloguePrice;
      lineTotalPaise = multiplyPaiseByInt(unitPricePaise, item.quantity);
    }

    resolvedLines.push({
      itemKey,
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      quantity: item.quantity,
      pricingMode,
      unitPricePaise,
      lineTotalPaise,
      availableStock: product.stockQuantity,
    });
  });

  const billTotalPaise = sumPaise(resolvedLines.map((l) => l.lineTotalPaise));

  let cashReceivedPaise = command.cashReceivedPaise ?? (command.remainderAsCredit ? 0 : billTotalPaise);
  if (cashReceivedPaise > billTotalPaise && billTotalPaise > 0) {
    warnings.push("Cash received bill total se zyada hai. Kripya payment split check karein.");
    cashReceivedPaise = billTotalPaise;
  }

  const creditCreatedPaise =
    billTotalPaise > 0 ? subtractPaise(billTotalPaise, cashReceivedPaise) : 0;

  if (creditCreatedPaise > 0 && !resolvedCustomer && questions.every((q) => q.kind !== "customer")) {
    questions.push({
      id: "clarify_credit_customer",
      kind: "customer",
      targetKey: "customerId",
      prompt: "Udhaar (credit) record karne ke liye customer chunna zaroori hai.",
      options: customers.map((c) => ({ value: c.id, label: c.name })),
    });
  }

  // Ensure payment invariant
  if (resolvedLines.length > 0 && addPaise(cashReceivedPaise, creditCreatedPaise) !== billTotalPaise) {
    warnings.push("Cash aur credit ka total bill se match nahi kar raha.");
  }

  return {
    status: questions.length > 0 ? "needs_clarification" : "ready",
    transcript: command.transcript,
    customer: resolvedCustomer
      ? {
          id: resolvedCustomer.id,
          name: resolvedCustomer.name,
          currentBalancePaise: resolvedCustomer.outstandingBalancePaise,
        }
      : null,
    items: resolvedLines,
    billTotalPaise,
    cashReceivedPaise,
    creditCreatedPaise,
    clarifications: questions,
    warnings,
  };
}
