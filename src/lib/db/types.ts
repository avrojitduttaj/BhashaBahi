import type { MoneyPaise } from "@/lib/money/paise";

export type ShopRole = "owner" | "manager" | "staff";

export interface ControlUser {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
}

export interface ControlShop {
  id: string;
  slug: string;
  name: string;
  status: "provisioning" | "active" | "suspended" | "deleted";
}

export interface ShopMembership {
  id: string;
  userId: string;
  shopId: string;
  role: ShopRole;
  revokedAt: string | null;
}

export interface ShopDbAssignment {
  shopId: string;
  dbName: string;
  secretRef: string;
  migrationVersion: number;
  provisioningStatus: "pending" | "active" | "failed";
}

export interface ProductRecord {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
  unit: string;
  sellingPricePaise: MoneyPaise | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface CustomerRecord {
  id: string;
  name: string;
  normalizedName: string;
  phone: string | null;
  outstandingBalancePaise: MoneyPaise;
}

export interface SaleItemInput {
  productId: string;
  productNameSnapshot: string;
  unitSnapshot: string;
  quantity: number;
  unitPricePaise: MoneyPaise | null;
  lineTotalPaise: MoneyPaise;
}

export interface ConfirmedSaleResult {
  saleId: string;
  referenceCode: string;
  customerId: string | null;
  customerName: string | null;
  billTotalPaise: MoneyPaise;
  cashReceivedPaise: MoneyPaise;
  creditCreatedPaise: MoneyPaise;
  items: SaleItemInput[];
  createdAt: string;
  idempotentReplay: boolean;
  customerNewBalancePaise: MoneyPaise | null;
}

export interface SaleSummaryRecord {
  id: string;
  referenceCode: string;
  customerId: string | null;
  customerName: string | null;
  billTotalPaise: MoneyPaise;
  cashReceivedPaise: MoneyPaise;
  creditCreatedPaise: MoneyPaise;
  status: "confirmed" | "voided";
  createdAt: string;
  items: SaleItemInput[];
}

export interface DashboardSummary {
  periodLabel: string;
  salesTotalPaise: MoneyPaise;
  cashFromSalesPaise: MoneyPaise;
  creditCreatedPaise: MoneyPaise;
  repaymentsReceivedPaise: MoneyPaise;
  totalOutstandingDuesPaise: MoneyPaise;
  lowStockCount: number;
  lowStockProducts: ProductRecord[];
  recentSales: SaleSummaryRecord[];
}
