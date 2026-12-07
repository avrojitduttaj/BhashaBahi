import {
  addPaise,
  multiplyPaiseByInt,
  subtractPaise,
  type MoneyPaise,
} from "@/lib/money/paise";

export interface DemoProduct {
  id: string;
  name: string;
  unit: string;
  pricePaise: MoneyPaise;
  stock: number;
  lowStockThreshold: number;
}

export interface DemoCustomer {
  id: string;
  name: string;
  balancePaise: MoneyPaise;
}

export interface DemoLedgerEntry {
  id: string;
  kind: "sale" | "repayment";
  summary: string;
  customerName: string;
  totalPaise: MoneyPaise;
  cashPaise: MoneyPaise;
  creditDeltaPaise: number; // positive adds udhaar, negative reduces udhaar
  timestampLabel: string;
}

export interface DemoShopState {
  shopName: string;
  products: DemoProduct[];
  customers: DemoCustomer[];
  entries: DemoLedgerEntry[];
  todaySalesPaise: MoneyPaise;
  cashFromSalesPaise: MoneyPaise;
  repaymentsPaise: MoneyPaise;
}

export function createInitialDemoState(): DemoShopState {
  return {
    shopName: "Nanda General Store (Fictional Demo)",
    products: [
      { id: "demo_atta", name: "Atta (5kg Packet)", unit: "packet", pricePaise: 6000, stock: 24, lowStockThreshold: 5 },
      { id: "demo_oil", name: "Cooking Oil (1L)", unit: "bottle", pricePaise: 18000, stock: 14, lowStockThreshold: 4 },
      { id: "demo_dal", name: "Toor Dal (1kg)", unit: "kg", pricePaise: 12000, stock: 4, lowStockThreshold: 5 },
      { id: "demo_sugar", name: "Sugar (1kg)", unit: "kg", pricePaise: 4500, stock: 28, lowStockThreshold: 8 },
      { id: "demo_biscuit", name: "Parle-G Biscuit", unit: "packet", pricePaise: 1000, stock: 40, lowStockThreshold: 10 },
    ],
    customers: [
      { id: "demo_rajesh", name: "Rajesh (Fictional)", balancePaise: 25000 },
      { id: "demo_mohan", name: "Mohan (Fictional)", balancePaise: 12000 },
      { id: "demo_sunita", name: "Sunita (Fictional)", balancePaise: 0 },
    ],
    entries: [
      {
        id: "demo_e1",
        kind: "sale",
        summary: "Cooking Oil (1L) × 1, Sugar (1kg) × 1",
        customerName: "Rajesh (Fictional)",
        totalPaise: 22500,
        cashPaise: 10000,
        creditDeltaPaise: 12500,
        timestampLabel: "10:15 AM",
      },
      {
        id: "demo_e2",
        kind: "repayment",
        summary: "Cash udhaar repayment",
        customerName: "Mohan (Fictional)",
        totalPaise: 8000,
        cashPaise: 8000,
        creditDeltaPaise: -8000,
        timestampLabel: "11:05 AM",
      },
    ],
    todaySalesPaise: 22500,
    cashFromSalesPaise: 10000,
    repaymentsPaise: 8000,
  };
}

export function applyDemoSale(
  state: DemoShopState,
  input: {
    productId: string;
    quantity: number;
    customerId: string | null;
    cashPaidPaise: MoneyPaise;
  }
): { ok: true; next: DemoShopState; entry: DemoLedgerEntry } | { ok: false; error: string } {
  const product = state.products.find((p) => p.id === input.productId);
  if (!product) return { ok: false, error: "Selected product not found." };
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    return { ok: false, error: "Quantity must be a positive whole number." };
  }
  if (product.stock < input.quantity) {
    return { ok: false, error: `Only ${product.stock} ${product.unit} left in demo stock.` };
  }

  const billTotalPaise = multiplyPaiseByInt(product.pricePaise, input.quantity);
  if (input.cashPaidPaise < 0 || input.cashPaidPaise > billTotalPaise) {
    return { ok: false, error: "Cash paid must be between ₹0 and the bill total." };
  }

  const creditCreatedPaise = subtractPaise(billTotalPaise, input.cashPaidPaise);
  const customer = input.customerId
    ? state.customers.find((c) => c.id === input.customerId) ?? null
    : null;

  if (creditCreatedPaise > 0 && !customer) {
    return { ok: false, error: "Please select a customer when part of the bill is udhaar." };
  }

  const entry: DemoLedgerEntry = {
    id: `demo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: "sale",
    summary: `${product.name} × ${input.quantity}`,
    customerName: customer ? customer.name : "Walk-in Customer",
    totalPaise: billTotalPaise,
    cashPaise: input.cashPaidPaise,
    creditDeltaPaise: creditCreatedPaise,
    timestampLabel: "Just now",
  };

  const next: DemoShopState = {
    ...state,
    products: state.products.map((p) =>
      p.id === product.id ? { ...p, stock: p.stock - input.quantity } : p
    ),
    customers: state.customers.map((c) =>
      customer && c.id === customer.id
        ? { ...c, balancePaise: addPaise(c.balancePaise, creditCreatedPaise) }
        : c
    ),
    entries: [entry, ...state.entries],
    todaySalesPaise: addPaise(state.todaySalesPaise, billTotalPaise),
    cashFromSalesPaise: addPaise(state.cashFromSalesPaise, input.cashPaidPaise),
  };

  return { ok: true, next, entry };
}

export function applyDemoRepayment(
  state: DemoShopState,
  input: { customerId: string; amountPaise: MoneyPaise }
): { ok: true; next: DemoShopState; entry: DemoLedgerEntry } | { ok: false; error: string } {
  const customer = state.customers.find((c) => c.id === input.customerId);
  if (!customer) return { ok: false, error: "Customer not found." };
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
    return { ok: false, error: "Repayment amount must be greater than ₹0." };
  }
  if (input.amountPaise > customer.balancePaise) {
    return {
      ok: false,
      error: `Repayment cannot exceed ${customer.name}'s outstanding balance.`,
    };
  }

  const entry: DemoLedgerEntry = {
    id: `demo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: "repayment",
    summary: "Cash udhaar repayment",
    customerName: customer.name,
    totalPaise: input.amountPaise,
    cashPaise: input.amountPaise,
    creditDeltaPaise: -input.amountPaise,
    timestampLabel: "Just now",
  };

  const next: DemoShopState = {
    ...state,
    customers: state.customers.map((c) =>
      c.id === customer.id
        ? { ...c, balancePaise: subtractPaise(c.balancePaise, input.amountPaise) }
        : c
    ),
    entries: [entry, ...state.entries],
    repaymentsPaise: addPaise(state.repaymentsPaise, input.amountPaise),
  };

  return { ok: true, next, entry };
}
