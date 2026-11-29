import { describe, expect, it } from "vitest";
import { classifyIntent } from "@/lib/assistant/nlu";
import { AssistantExecuteRequestSchema } from "@/lib/assistant/schemas";

describe("Universal Voice Assistant — Hindi/English/Hinglish Intent Classification", () => {
  it("routes sales and billing utterances to create_sale", () => {
    expect(classifyIntent("Ravi ko do atta packet diye, dono ka total 120 rupaye.").intent).toBe("create_sale");
    expect(classifyIntent("Do kilo aata aur ek litre tel ka bill banao.").intent).toBe("create_sale");
    expect(classifyIntent("₹200 ka cash sale record karo.").intent).toBe("create_sale");
  });

  it("distinguishes informational khata queries from direct credit mutations", () => {
    const q1 = classifyIntent("Ravi ka khata dikhao.");
    expect(q1.intent).toBe("query_customer_khata");

    const q2 = classifyIntent("Ravi par kitna udhaar baaki hai?");
    expect(q2.intent).toBe("query_customer_khata");

    const q3 = classifyIntent("Aaj sabse zyada udhaar kis customer ka hai?");
    expect(q3.intent).toBe("query_top_credit");

    const mut = classifyIntent("Ravi ko ₹300 ka udhaar add karo.");
    expect(mut.intent).toBe("add_customer_credit");
    if (mut.intent === "add_customer_credit") {
      expect(mut.customerName).toBe("Ravi");
      expect(mut.amountPaise).toBe(30000);
    }
  });

  it("classifies repayments separately from sales and handles repayment queries", () => {
    const rep = classifyIntent("Ravi ne ₹100 udhaar wapas kiya.");
    expect(rep.intent).toBe("record_repayment");
    if (rep.intent === "record_repayment") {
      expect(rep.customerName).toBe("Ravi");
      expect(rep.amountPaise).toBe(10000);
    }

    const rep2 = classifyIntent("Ravi ka ₹200 payment receive hua.");
    expect(rep2.intent).toBe("record_repayment");

    const repQuery = classifyIntent("Aaj kitna udhaar recover hua?");
    expect(repQuery.intent).toBe("query_hisaab");
    if (repQuery.intent === "query_hisaab") {
      expect(repQuery.metric).toBe("repayments");
    }
  });

  it("distinguishes stock inquiries, stock receipts, and stock adjustments", () => {
    expect(classifyIntent("Toor dal ka stock kitna bacha hai?").intent).toBe("query_inventory");
    expect(classifyIntent("Kaunse products low stock mein hain?").intent).toBe("query_low_stock");
    expect(classifyIntent("Aaj ka stock update dikhao.").intent).toBe("query_stock_movements");

    const add = classifyIntent("Supplier se 20 kilo chawal aaya.");
    expect(add.intent).toBe("add_stock");
    if (add.intent === "add_stock") {
      expect(add.quantity).toBe(20);
    }

    const adj = classifyIntent("Parle-G ka stock 10 packet kam karo.");
    expect(adj.intent).toBe("adjust_stock");
    if (adj.intent === "adjust_stock") {
      expect(adj.quantity).toBe(10);
      expect(adj.direction).toBe("decrease");
    }
  });

  it("reports missing supplier and expense modules honestly", () => {
    expect(classifyIntent("Aaj ki supplier purchases dikhao.").intent).toBe("unsupported_supplier");
    expect(classifyIntent("Gupta Traders ka outstanding payment batao.").intent).toBe("unsupported_supplier");
    expect(classifyIntent("Aaj ka kharcha ₹500 likho.").intent).toBe("unsupported_expense");
  });

  it("classifies daily hisaab & period reports", () => {
    const today = classifyIntent("Aaj kitni bikri hui?");
    expect(today).toEqual({ intent: "query_hisaab", period: "today", metric: "sales" });

    const yest = classifyIntent("Kal ki sales dikhao.");
    expect(yest).toEqual({ intent: "query_hisaab", period: "yesterday", metric: "sales" });

    const month = classifyIntent("Is mahine ka hisaab batao.");
    expect(month).toEqual({ intent: "query_hisaab", period: "this_month", metric: "all" });
  });

  it("classifies transaction queries, bill corrections, and product/customer management", () => {
    expect(classifyIntent("Meri recent transactions dikhao.").intent).toBe("query_transactions");
    const corr = classifyIntent("Pichhle bill mein quantity 2 nahi, 3 thi.");
    expect(corr.intent).toBe("correct_sale_quantity");
    if (corr.intent === "correct_sale_quantity") {
      expect(corr.newQuantity).toBe(3);
    }

    expect(classifyIntent("Naya product add karo.").intent).toBe("create_product");
    expect(classifyIntent("Parle-G ka selling price batao.").intent).toBe("query_product_price");
    expect(classifyIntent("Naye customer Mohan ko add karo.").intent).toBe("create_customer");
  });

  it("distinguishes all 7 semantic audit commands accurately", () => {
    const incoming = classifyIntent("10 kg rice Aaya");
    expect(incoming).toEqual({
      intent: "add_stock",
      productName: "rice",
      quantity: 10,
      unit: "kg",
      supplierMentioned: undefined,
    });

    expect(classifyIntent("Rice kitna bacha hai?").intent).toBe("query_inventory");

    const adj = classifyIntent("10 kg rice kam karo");
    expect(adj).toEqual({
      intent: "adjust_stock",
      productName: "rice",
      quantity: 10,
      unit: "kg",
      direction: "decrease",
    });

    expect(classifyIntent("10 kg rice becha").intent).toBe("create_sale");
    expect(classifyIntent("Ravi ko rice udhaar diya").intent).toBe("create_sale");

    const repay = classifyIntent("Ravi ne ₹500 wapas diye");
    expect(repay.intent).toBe("record_repayment");
    if (repay.intent === "record_repayment") {
      expect(repay.customerName).toBe("Ravi");
      expect(repay.amountPaise).toBe(50000);
    }

    const cashQuery = classifyIntent("Aaj kitna cash aaya?");
    expect(cashQuery).toEqual({ intent: "query_hisaab", period: "today", metric: "cash" });
  });
});

describe("Assistant Execution Schema Validation", () => {
  it("validates repayment and rejects invalid zero/negative amounts", () => {
    const ok = AssistantExecuteRequestSchema.safeParse({
      type: "record_repayment",
      idempotencyKey: "idem-12345678",
      transcript: "Ravi ne 100 wapas kiya",
      customerId: "cust_a_ravi",
      amountPaise: 10000,
      paymentMethod: "cash",
    });
    expect(ok.success).toBe(true);

    const bad = AssistantExecuteRequestSchema.safeParse({
      type: "record_repayment",
      idempotencyKey: "idem-12345678",
      transcript: "Ravi ne 0 wapas kiya",
      customerId: "cust_a_ravi",
      amountPaise: 0,
      paymentMethod: "cash",
    });
    expect(bad.success).toBe(false);
  });

  it("rejects zero stock delta", () => {
    const bad = AssistantExecuteRequestSchema.safeParse({
      type: "adjust_stock",
      idempotencyKey: "idem-12345678",
      transcript: "adjust",
      productId: "prod_a_atta",
      quantityDelta: 0,
      reason: "damaged",
    });
    expect(bad.success).toBe(false);
  });
});
