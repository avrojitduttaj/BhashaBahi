import crypto from "node:crypto";
import type { Pool } from "pg";
import { interpretTranscriptForShop } from "@/lib/commands/interpreter";
import { listCustomers, listProducts, listSales } from "@/lib/db/shop-repo";
import type { CustomerRecord, ProductRecord } from "@/lib/db/types";
import { formatINR, rupeesToPaise } from "@/lib/money/paise";
import { classifyIntent } from "./nlu";
import type { AssistantExecuteRequest, AssistantInterpretRequest } from "./schemas";
import {
  queryCustomerKhataDetail,
  queryHisaabByPeriod,
  queryStockMovementsByPeriod,
  queryTopCreditCustomer,
  queryTransactionsFiltered,
} from "./services";

export type AssistantInterpretResponse =
  | {
      kind: "answer";
      intentLabel: string;
      title: string;
      summary: string;
      rows: Array<{ label: string; value: string }>;
      readOnly: true;
    }
  | {
      kind: "clarification";
      intentLabel: string;
      prompt: string;
      clarificationKey:
        | "customerId"
        | "productId"
        | "saleId"
        | "reason"
        | "phone"
        | "productName"
        | "unit"
        | "sellingPriceRupees"
        | "createProductForStock"
        | "unitConfirmed";
      inputType: "select" | "text" | "number";
      options?: Array<{ value: string; label: string }>;
    }
  | {
      kind: "confirmation";
      intentLabel: string;
      title: string;
      summaryRows: Array<{ label: string; value: string; tone?: "default" | "success" | "warning" }>;
      executePayload: AssistantExecuteRequest;
    }
  | {
      kind: "sale_proposal";
      intentLabel: string;
      proposal: Extract<ReturnType<typeof interpretTranscriptForShop>, { kind: "sale_proposal" }>["proposal"];
    };

function findCustomers(name: string | undefined, customers: CustomerRecord[]): CustomerRecord[] {
  if (!name) return [];
  const q = name.toLowerCase().trim();
  const exact = customers.filter((c) => c.normalizedName === q || c.name.toLowerCase() === q);
  if (exact.length > 0) return exact;
  return customers.filter((c) => c.normalizedName.includes(q) || c.name.toLowerCase().includes(q));
}

function findProducts(name: string | undefined, products: ProductRecord[]): ProductRecord[] {
  if (!name) return [];
  const q = name.toLowerCase().trim();
  const exact = products.filter(
    (p) =>
      p.normalizedName === q ||
      p.name.toLowerCase() === q ||
      p.aliases.some((a) => a.toLowerCase() === q)
  );
  if (exact.length > 0) return exact;
  return products.filter(
    (p) =>
      p.normalizedName.includes(q) ||
      q.includes(p.normalizedName) ||
      p.name.toLowerCase().includes(q) ||
      p.aliases.some((a) => q.includes(a.toLowerCase()) || a.toLowerCase().includes(q))
  );
}

export async function routeAssistantInterpret(
  pool: Pool,
  req: AssistantInterpretRequest
): Promise<AssistantInterpretResponse> {
  const { transcript, clarifications } = req;
  const recognized = classifyIntent(transcript);
  const [catalogue, customers] = await Promise.all([listProducts(pool), listCustomers(pool)]);
  const idempotencyKey = crypto.randomUUID();

  // --- Unsupported modules (honest missing-dependency reporting) ---
  if (recognized.intent === "unsupported_supplier") {
    return {
      kind: "answer",
      intentLabel: "Supplier & Purchases",
      title: "Module Not Yet Implemented",
      summary: recognized.reason,
      rows: [{ label: "Missing schema", value: "suppliers & supplier_purchases tables" }],
      readOnly: true,
    };
  }

  if (recognized.intent === "unsupported_expense") {
    return {
      kind: "answer",
      intentLabel: "Expenses",
      title: "Expense Module Not Implemented",
      summary: recognized.reason,
      rows: [{ label: "Status", value: "Expenses are not tracked or mixed with sales/repayments" }],
      readOnly: true,
    };
  }

  // --- Daily Hisaab & Reports ---
  if (recognized.intent === "query_hisaab") {
    const h = await queryHisaabByPeriod(pool, recognized.period);
    const periodTitle =
      recognized.period === "today"
        ? "Today's Hisaab"
        : recognized.period === "yesterday"
          ? "Yesterday's Hisaab"
          : "This Month's Hisaab";

    return {
      kind: "answer",
      intentLabel: "Daily Hisaab & Reports",
      title: periodTitle,
      summary: `${h.billCount} confirmed bills in this period.`,
      rows: [
        { label: "Sales Total", value: formatINR(h.salesTotalPaise) },
        { label: "Cash Received (Sales)", value: formatINR(h.cashFromSalesPaise) },
        { label: "Credit Created (Udhaar)", value: formatINR(h.creditCreatedPaise) },
        { label: "Repayments Recovered", value: formatINR(h.repaymentsReceivedPaise) },
        { label: "Total Outstanding Dues", value: formatINR(h.totalOutstandingDuesPaise) },
      ],
      readOnly: true,
    };
  }

  // --- Top Credit Customer ---
  if (recognized.intent === "query_top_credit") {
    const top = await queryTopCreditCustomer(pool);
    return {
      kind: "answer",
      intentLabel: "Customer Khata",
      title: "Highest Outstanding Udhaar",
      summary:
        top.length === 0
          ? "Kisi bhi customer par abhi udhaar baaki nahi hai."
          : `${top[0]!.name} par sabse zyada ${formatINR(top[0]!.outstandingBalancePaise)} udhaar baaki hai.`,
      rows: top.map((c) => ({ label: c.name, value: formatINR(c.outstandingBalancePaise) })),
      readOnly: true,
    };
  }

  // --- Customer Khata Lookup ---
  if (recognized.intent === "query_customer_khata") {
    let customer = clarifications?.customerId
      ? customers.find((c) => c.id === clarifications.customerId)
      : undefined;

    if (!customer) {
      const matches = findCustomers(recognized.customerName, customers);
      if (matches.length === 1) {
        customer = matches[0];
      } else {
        return {
          kind: "clarification",
          intentLabel: "Customer Khata",
          prompt:
            matches.length > 1
              ? `${recognized.customerName} naam ke ${matches.length} customers hain. Kaunsa customer?`
              : "Kis customer ka khata dekhna hai?",
          clarificationKey: "customerId",
          inputType: "select",
          options: (matches.length > 1 ? matches : customers).map((c) => ({
            value: c.id,
            label: `${c.name} (${formatINR(c.outstandingBalancePaise)})`,
          })),
        };
      }
    }

    const detail = await queryCustomerKhataDetail(pool, customer!.id);
    if (!detail) {
      return {
        kind: "answer",
        intentLabel: "Customer Khata",
        title: "Customer Not Found",
        summary: "Customer record nahi mila.",
        rows: [],
        readOnly: true,
      };
    }

    const rows: Array<{ label: string; value: string }> = [
      { label: "Customer", value: detail.customer.name },
      { label: "Outstanding Balance", value: formatINR(detail.customer.outstandingBalancePaise) },
    ];
    for (const s of detail.recentSales.slice(0, 3)) {
      rows.push({
        label: `Bill ${s.referenceCode}`,
        value: `${formatINR(s.billTotalPaise)} (Udhaar ${formatINR(s.creditCreatedPaise)})`,
      });
    }

    return {
      kind: "answer",
      intentLabel: "Customer Khata",
      title: `${detail.customer.name} — Khata`,
      summary: `Current outstanding udhaar: ${formatINR(detail.customer.outstandingBalancePaise)}`,
      rows,
      readOnly: true,
    };
  }

  // --- Repayment ---
  if (recognized.intent === "record_repayment") {
    let customer = clarifications?.customerId
      ? customers.find((c) => c.id === clarifications.customerId)
      : undefined;

    if (!customer) {
      const matches = findCustomers(recognized.customerName, customers);
      if (matches.length === 1) customer = matches[0];
      else {
        return {
          kind: "clarification",
          intentLabel: "Record Repayment",
          prompt: "Kis customer ne repayment diya hai?",
          clarificationKey: "customerId",
          inputType: "select",
          options: customers.map((c) => ({
            value: c.id,
            label: `${c.name} (Dues: ${formatINR(c.outstandingBalancePaise)})`,
          })),
        };
      }
    }

    const clarifiedAmountPaise =
      typeof clarifications?.sellingPriceRupees === "number"
        ? rupeesToPaise(clarifications.sellingPriceRupees)
        : undefined;
    const amountPaise = clarifiedAmountPaise ?? recognized.amountPaise;
    if (!amountPaise || amountPaise <= 0) {
      return {
        kind: "clarification",
        intentLabel: "Record Repayment",
        prompt: `${customer!.name} ne kitne rupaye wapas kiye?`,
        clarificationKey: "sellingPriceRupees",
        inputType: "number",
      };
    }

    if (amountPaise > customer!.outstandingBalancePaise) {
      return {
        kind: "clarification",
        intentLabel: "Repayment Amount Check",
        prompt: `${formatINR(amountPaise)} is more than ${customer!.name}'s current outstanding balance of ${formatINR(customer!.outstandingBalancePaise)}. Enter the amount actually received (up to ${formatINR(customer!.outstandingBalancePaise)}), or cancel.`,
        clarificationKey: "sellingPriceRupees",
        inputType: "number",
      };
    }

    const afterBalance = Math.max(0, customer!.outstandingBalancePaise - amountPaise);

    return {
      kind: "confirmation",
      intentLabel: "Repayment Confirmation",
      title: "Record Customer Repayment",
      summaryRows: [
        { label: "Customer", value: customer!.name },
        { label: "Amount Received", value: formatINR(amountPaise), tone: "success" },
        {
          label: "Payment Method",
          value: recognized.paymentMethod === "unspecified" ? "Not specified" : recognized.paymentMethod.toUpperCase(),
        },
        { label: "Current Outstanding", value: formatINR(customer!.outstandingBalancePaise) },
        { label: "Balance After Repayment", value: formatINR(afterBalance), tone: "warning" },
      ],
      executePayload: {
        type: "record_repayment",
        idempotencyKey,
        transcript,
        customerId: customer!.id,
        amountPaise,
        paymentMethod: recognized.paymentMethod,
      },
    };
  }

  // --- Explicit Direct Credit Entry ---
  if (recognized.intent === "add_customer_credit") {
    let customer = clarifications?.customerId
      ? customers.find((c) => c.id === clarifications.customerId)
      : undefined;

    if (!customer) {
      const matches = findCustomers(recognized.customerName, customers);
      if (matches.length === 1) customer = matches[0];
      else {
        return {
          kind: "clarification",
          intentLabel: "Add Udhaar",
          prompt: "Kis customer ke khate mein udhaar likhna hai?",
          clarificationKey: "customerId",
          inputType: "select",
          options: customers.map((c) => ({ value: c.id, label: c.name })),
        };
      }
    }

    const amountPaise = recognized.amountPaise ?? 0;
    if (amountPaise <= 0) {
      return {
        kind: "clarification",
        intentLabel: "Add Udhaar",
        prompt: `${customer!.name} ke naam kitna udhaar likhna hai?`,
        clarificationKey: "sellingPriceRupees",
        inputType: "number",
      };
    }

    return {
      kind: "confirmation",
      intentLabel: "Direct Udhaar Confirmation",
      title: "Add Customer Udhaar",
      summaryRows: [
        { label: "Customer", value: customer!.name },
        { label: "Udhaar Amount", value: formatINR(amountPaise), tone: "warning" },
        {
          label: "New Balance",
          value: formatINR(customer!.outstandingBalancePaise + amountPaise),
        },
      ],
      executePayload: {
        type: "add_customer_credit",
        idempotencyKey,
        transcript,
        customerId: customer!.id,
        amountPaise,
      },
    };
  }

  // --- Inventory & Stock ---
  if (recognized.intent === "query_low_stock") {
    const low = catalogue.filter((p) => p.stockQuantity <= p.lowStockThreshold);
    return {
      kind: "answer",
      intentLabel: "Low Stock",
      title: "Low Stock Products",
      summary:
        low.length === 0
          ? "Abhi koi bhi product low stock mein nahi hai."
          : `${low.length} product(s) low stock threshold par ya usse kam hain.`,
      rows: low.map((p) => ({
        label: p.name,
        value: `${p.stockQuantity} ${p.unit} (Threshold: ${p.lowStockThreshold})`,
      })),
      readOnly: true,
    };
  }

  if (recognized.intent === "query_stock_movements") {
    const moves = await queryStockMovementsByPeriod(pool, recognized.period);
    return {
      kind: "answer",
      intentLabel: "Stock Movements",
      title: "Stock Updates",
      summary: moves.length === 0 ? "Is period mein koi stock movement nahi hui." : `${moves.length} recent movements.`,
      rows: moves.map((m) => ({
        label: `${m.productName} (${m.movementType})`,
        value: `${m.quantityDelta > 0 ? "+" : ""}${m.quantityDelta} ${m.unit}`,
      })),
      readOnly: true,
    };
  }

  if (recognized.intent === "query_inventory") {
    const matches = findProducts(recognized.productName, catalogue);
    return {
      kind: "answer",
      intentLabel: "Inventory Check",
      title: "Current Stock",
      summary:
        matches.length === 0
          ? `"${recognized.productName}" catalogue mein nahi mila.`
          : "Persisted stock quantities (read-only):",
      rows: matches.map((p) => ({
        label: p.name,
        value: `${p.stockQuantity} ${p.unit}`,
      })),
      readOnly: true,
    };
  }

  if (recognized.intent === "add_stock" || recognized.intent === "adjust_stock") {
    const qty = recognized.quantity ?? 1;
    const isAdjust = recognized.intent === "adjust_stock";
    const spokenUnit = recognized.unit;

    let product = clarifications?.productId
      ? catalogue.find((p) => p.id === clarifications.productId)
      : undefined;

    if (!product) {
      const matches = findProducts(recognized.productName, catalogue);
      if (matches.length === 1) {
        product = matches[0];
      } else if (matches.length > 1) {
        // Ambiguous: show ONLY matching candidates, never unrelated products
        return {
          kind: "clarification",
          intentLabel: isAdjust ? "Stock Adjustment" : "Stock Receipt",
          prompt: `"${recognized.productName}" ke ${matches.length} products mile. Kaunsa wala?`,
          clarificationKey: "productId",
          inputType: "select",
          options: matches.map((p) => ({
            value: p.id,
            label: `${p.name} (${p.stockQuantity} ${p.unit})`,
          })),
        };
      } else {
        // 0 matches in active shop's catalogue: preserve extracted productName, quantity, and unit!
        const missingName = recognized.productName?.trim();
        if (!missingName) {
          return {
            kind: "clarification",
            intentLabel: isAdjust ? "Stock Adjustment" : "Stock Receipt",
            prompt: "Kis product ka stock update karna hai? Product ka naam likhein.",
            clarificationKey: "productName",
            inputType: "text",
          };
        }

        const displayMissing = missingName.charAt(0).toUpperCase() + missingName.slice(1);

        if (isAdjust) {
          return {
            kind: "answer",
            intentLabel: "Stock Adjustment",
            title: "Product Not in Catalogue",
            summary: `Product "${displayMissing}" is shop ke catalogue mein nahi mila. Stock adjust karne ke liye pehle sahi product naam check karein.`,
            rows: [
              { label: "Detected Product", value: displayMissing },
              { label: "Detected Quantity", value: `${qty}${spokenUnit ? ` ${spokenUnit}` : ""}` },
            ],
            readOnly: true,
          };
        }

        // Incoming stock for a product not yet in catalogue: offer to create product + add stock
        if (clarifications?.createProductForStock !== "yes") {
          return {
            kind: "clarification",
            intentLabel: "New Product & Stock Receipt",
            prompt: `Product "${displayMissing}" aapke catalogue mein nahi hai. Kya aap "${displayMissing}" (${spokenUnit ?? "unit"}) naya product add karke ${qty}${spokenUnit ? ` ${spokenUnit}` : ""} stock record karna chahte hain?`,
            clarificationKey: "createProductForStock",
            inputType: "select",
            options: [
              {
                value: "yes",
                label: `Haan, "${displayMissing}" (${spokenUnit ?? "unit"}) add karein + ${qty} stock`,
              },
            ],
          };
        }

        const unitToUse = spokenUnit ?? clarifications?.unit;
        if (!unitToUse) {
          return {
            kind: "clarification",
            intentLabel: "New Product & Stock Receipt",
            prompt: `"${displayMissing}" ki unit kya hai? (kg, packet, bottle, litre, piece)`,
            clarificationKey: "unit",
            inputType: "text",
          };
        }

        if (clarifications?.sellingPriceRupees === undefined) {
          return {
            kind: "clarification",
            intentLabel: "New Product & Stock Receipt",
            prompt: `"${displayMissing}" (${unitToUse}) ki selling price (₹ per ${unitToUse}) batayein:`,
            clarificationKey: "sellingPriceRupees",
            inputType: "number",
          };
        }

        const pricePaise = rupeesToPaise(clarifications.sellingPriceRupees);
        return {
          kind: "confirmation",
          intentLabel: "Create Product & Add Stock",
          title: `Add "${displayMissing}" + ${qty} ${unitToUse} Stock`,
          summaryRows: [
            { label: "New Product", value: displayMissing },
            { label: "Unit", value: unitToUse },
            { label: "Selling Price", value: `${formatINR(pricePaise)} / ${unitToUse}` },
            { label: "Opening Stock", value: `${qty} ${unitToUse}`, tone: "success" },
          ],
          executePayload: {
            type: "create_product",
            idempotencyKey,
            transcript,
            name: displayMissing,
            unit: unitToUse,
            sellingPricePaise: pricePaise,
            openingStock: qty,
            lowStockThreshold: 5,
          },
        };
      }
    }

    // Unit compatibility check when matched product exists
    if (spokenUnit && product!.unit.toLowerCase() !== spokenUnit.toLowerCase() && clarifications?.unitConfirmed !== "yes") {
      return {
        kind: "clarification",
        intentLabel: isAdjust ? "Stock Adjustment" : "Stock Receipt",
        prompt: `${product!.name} ki configured unit "${product!.unit}" hai, lekin aapne "${spokenUnit}" bola. Kya ${qty} ${product!.unit} record karein?`,
        clarificationKey: "unitConfirmed",
        inputType: "select",
        options: [
          {
            value: "yes",
            label: `Haan, ${qty} ${product!.unit} (${product!.name}) record karein`,
          },
        ],
      };
    }

    const delta = isAdjust && recognized.direction === "decrease" ? -qty : qty;

    if (isAdjust && !clarifications?.reason) {
      return {
        kind: "clarification",
        intentLabel: "Stock Adjustment",
        prompt: `${product!.name} ka stock ${Math.abs(delta)} ${product!.unit} kam karne ka reason batayein (e.g., damaged, expired, count correction):`,
        clarificationKey: "reason",
        inputType: "text",
      };
    }

    const reason = isAdjust
      ? clarifications!.reason!
      : recognized.supplierMentioned
        ? `Stock receipt (supplier noted: ${recognized.supplierMentioned}; supplier payable ledger not enabled)`
        : "Stock receipt";

    return {
      kind: "confirmation",
      intentLabel: isAdjust ? "Stock Adjustment Confirmation" : "Stock Receipt Confirmation",
      title: isAdjust ? "Adjust Inventory" : "Record Incoming Stock",
      summaryRows: [
        { label: "Product", value: product!.name },
        { label: "Change", value: `${delta > 0 ? "+" : ""}${delta} ${product!.unit}` },
        { label: "New Stock", value: `${product!.stockQuantity + delta} ${product!.unit}` },
        { label: "Reason", value: reason },
      ],
      executePayload: {
        type: isAdjust ? "adjust_stock" : "add_stock",
        idempotencyKey,
        transcript,
        productId: product!.id,
        quantityDelta: delta,
        reason,
      },
    };
  }

  // --- Transactions & Corrections ---
  if (recognized.intent === "query_transactions") {
    let customerId: string | undefined;
    if (recognized.customerName) {
      const m = findCustomers(recognized.customerName, customers);
      if (m.length === 1) customerId = m[0]!.id;
    }
    const sales = await queryTransactionsFiltered(pool, {
      customerId,
      period: recognized.period,
      limit: 6,
    });
    return {
      kind: "answer",
      intentLabel: "Transactions",
      title: "Recent Transactions",
      summary: sales.length === 0 ? "Koi matching transaction nahi mili." : `Showing ${sales.length} recent bill(s).`,
      rows: sales.map((s) => ({
        label: `${s.referenceCode} (${s.customerName ?? "Walk-in"})`,
        value: `${formatINR(s.billTotalPaise)} · ${s.status}`,
      })),
      readOnly: true,
    };
  }

  if (recognized.intent === "correct_sale_quantity") {
    const sales = await listSales(pool, 5);
    const confirmedSales = sales.filter((s) => s.status === "confirmed");
    if (confirmedSales.length === 0) {
      return {
        kind: "answer",
        intentLabel: "Bill Correction",
        title: "No Confirmed Bill Found",
        summary: "Correct karne ke liye koi confirmed bill available nahi hai.",
        rows: [],
        readOnly: true,
      };
    }

    const targetSale = clarifications?.saleId
      ? confirmedSales.find((s) => s.id === clarifications.saleId)
      : confirmedSales.length === 1
        ? confirmedSales[0]
        : undefined;

    if (!targetSale) {
      return {
        kind: "clarification",
        intentLabel: "Bill Correction",
        prompt: "Kaunsa bill correct karna hai?",
        clarificationKey: "saleId",
        inputType: "select",
        options: confirmedSales.map((s) => ({
          value: s.id,
          label: `${s.referenceCode} — ${s.customerName ?? "Walk-in"} (${formatINR(s.billTotalPaise)})`,
        })),
      };
    }

    const targetItem = targetSale.items[0];
    if (!targetItem || !recognized.newQuantity) {
      return {
        kind: "answer",
        intentLabel: "Bill Correction",
        title: "Incomplete Correction",
        summary: "Bill item ya nayi quantity clear nahi hai.",
        rows: [],
        readOnly: true,
      };
    }

    return {
      kind: "confirmation",
      intentLabel: "Auditable Bill Correction",
      title: `Void & Replace ${targetSale.referenceCode}`,
      summaryRows: [
        { label: "Original Bill", value: targetSale.referenceCode },
        { label: "Item", value: targetItem.productNameSnapshot },
        { label: "Old Quantity", value: `${targetItem.quantity} ${targetItem.unitSnapshot}` },
        { label: "New Quantity", value: `${recognized.newQuantity} ${targetItem.unitSnapshot}`, tone: "warning" },
        { label: "Audit Trail", value: "Original bill marked voided; replacement bill created" },
      ],
      executePayload: {
        type: "correct_sale_quantity",
        idempotencyKey,
        transcript,
        originalSaleId: targetSale.id,
        productId: targetItem.productId,
        newQuantity: recognized.newQuantity,
        reason: "Voice bill quantity correction",
      },
    };
  }

  // --- Product & Customer Management ---
  if (recognized.intent === "query_product_price") {
    const matches = findProducts(recognized.productName, catalogue);
    return {
      kind: "answer",
      intentLabel: "Product Price",
      title: "Selling Price",
      summary: matches.length === 0 ? "Product nahi mila." : "Current catalogue selling price:",
      rows: matches.map((p) => ({
        label: p.name,
        value:
          p.sellingPricePaise !== null
            ? `${formatINR(p.sellingPricePaise)} / ${p.unit}`
            : `Not set (${p.unit})`,
      })),
      readOnly: true,
    };
  }

  if (recognized.intent === "create_product") {
    if (!clarifications?.productName) {
      return {
        kind: "clarification",
        intentLabel: "Add Product",
        prompt: "Naye product ka naam batayein:",
        clarificationKey: "productName",
        inputType: "text",
      };
    }
    if (!clarifications?.unit) {
      return {
        kind: "clarification",
        intentLabel: "Add Product",
        prompt: `${clarifications.productName} ki unit kya hai? (packet, kg, bottle, litre, piece)`,
        clarificationKey: "unit",
        inputType: "text",
      };
    }
    if (clarifications.sellingPriceRupees === undefined) {
      return {
        kind: "clarification",
        intentLabel: "Add Product",
        prompt: `${clarifications.productName} (${clarifications.unit}) ki selling price (₹) batayein:`,
        clarificationKey: "sellingPriceRupees",
        inputType: "number",
      };
    }

    const pricePaise = rupeesToPaise(clarifications.sellingPriceRupees);
    return {
      kind: "confirmation",
      intentLabel: "Create Product Confirmation",
      title: "Add New Product",
      summaryRows: [
        { label: "Name", value: clarifications.productName },
        { label: "Unit", value: clarifications.unit },
        { label: "Selling Price", value: formatINR(pricePaise) },
        { label: "Opening Stock", value: `${clarifications.openingStock ?? 0} ${clarifications.unit}` },
      ],
      executePayload: {
        type: "create_product",
        idempotencyKey,
        transcript,
        name: clarifications.productName,
        unit: clarifications.unit,
        sellingPricePaise: pricePaise,
        openingStock: clarifications.openingStock ?? 0,
        lowStockThreshold: 5,
      },
    };
  }

  if (recognized.intent === "create_customer") {
    const name = recognized.name ?? clarifications?.productName;
    if (!name) {
      return {
        kind: "clarification",
        intentLabel: "Add Customer",
        prompt: "Naye customer ka naam batayein:",
        clarificationKey: "productName",
        inputType: "text",
      };
    }

    return {
      kind: "confirmation",
      intentLabel: "Create Customer Confirmation",
      title: "Add New Customer",
      summaryRows: [
        { label: "Customer Name", value: name },
        { label: "Phone", value: clarifications?.phone ?? "Not provided" },
      ],
      executePayload: {
        type: "create_customer",
        idempotencyKey,
        transcript,
        name,
        phone: clarifications?.phone ?? null,
      },
    };
  }

  if (recognized.intent === "update_customer_phone") {
    let customer = clarifications?.customerId
      ? customers.find((c) => c.id === clarifications.customerId)
      : undefined;

    if (!customer) {
      const matches = findCustomers(recognized.customerName, customers);
      if (matches.length === 1) customer = matches[0];
      else {
        return {
          kind: "clarification",
          intentLabel: "Update Customer Phone",
          prompt: "Kis customer ka phone number update karna hai?",
          clarificationKey: "customerId",
          inputType: "select",
          options: customers.map((c) => ({ value: c.id, label: c.name })),
        };
      }
    }

    const phone = recognized.phone ?? clarifications?.phone;
    if (!phone) {
      return {
        kind: "clarification",
        intentLabel: "Update Customer Phone",
        prompt: `${customer!.name} ka naya phone number likhein:`,
        clarificationKey: "phone",
        inputType: "text",
      };
    }

    return {
      kind: "confirmation",
      intentLabel: "Update Phone Confirmation",
      title: "Update Customer Phone",
      summaryRows: [
        { label: "Customer", value: customer!.name },
        { label: "New Phone", value: phone },
      ],
      executePayload: {
        type: "update_customer_phone",
        idempotencyKey,
        transcript,
        customerId: customer!.id,
        phone,
      },
    };
  }

  // --- Default: Sales & Billing ---
  const saleResult = interpretTranscriptForShop({
    transcript,
    catalogue,
    customers,
    clarifications: {
      customerId: clarifications?.customerId,
      productSelections: clarifications?.productSelections,
      priceMeanings: clarifications?.priceMeanings,
    },
  });

  if (saleResult.kind === "sale_proposal") {
    return {
      kind: "sale_proposal",
      intentLabel: "Sales & Billing",
      proposal: saleResult.proposal,
    };
  }

  return {
    kind: "answer",
    intentLabel: "Assistant",
    title: "Could Not Interpret",
    summary:
      "message" in saleResult
        ? saleResult.message
        : "Command samajh nahi aaya. Kripya dobara bolein.",
    rows: [],
    readOnly: true,
  };
}
