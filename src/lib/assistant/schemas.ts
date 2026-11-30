import { z } from "zod";
import { ConfirmSaleRequestSchema } from "@/lib/validation/commands";

export const ReportPeriodSchema = z.enum(["today", "yesterday", "this_month"]);
export type ReportPeriod = z.infer<typeof ReportPeriodSchema>;

export const HisaabMetricSchema = z.enum(["all", "sales", "cash", "credit", "repayments", "dues"]);
export type HisaabMetric = z.infer<typeof HisaabMetricSchema>;

export const ConfirmedRepaymentSchema = z.object({
  type: z.literal("record_repayment"),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  customerId: z.string().min(1),
  amountPaise: z.number().int().positive(),
  paymentMethod: z.enum(["cash", "upi", "unspecified"]).default("unspecified"),
});

export const ConfirmedDirectCreditSchema = z.object({
  type: z.literal("add_customer_credit"),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  customerId: z.string().min(1),
  amountPaise: z.number().int().positive(),
  note: z.string().max(200).optional(),
});

export const ConfirmedStockChangeSchema = z.object({
  type: z.enum(["add_stock", "adjust_stock"]),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  productId: z.string().min(1),
  quantityDelta: z.number().int().refine((n) => n !== 0, "Quantity delta cannot be zero"),
  reason: z.string().min(1).max(200),
});

export const ConfirmedCreateProductSchema = z.object({
  type: z.literal("create_product"),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(32),
  sellingPricePaise: z.number().int().nonnegative(),
  openingStock: z.number().int().nonnegative().default(0),
  lowStockThreshold: z.number().int().nonnegative().default(5),
});

export const ConfirmedCreateCustomerSchema = z.object({
  type: z.literal("create_customer"),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(20).nullable().default(null),
});

export const ConfirmedUpdateCustomerPhoneSchema = z.object({
  type: z.literal("update_customer_phone"),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  customerId: z.string().min(1),
  phone: z.string().trim().min(6).max(20),
});

export const ConfirmedCorrectSaleQuantitySchema = z.object({
  type: z.literal("correct_sale_quantity"),
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  originalSaleId: z.string().min(1),
  productId: z.string().min(1),
  newQuantity: z.number().int().positive(),
  reason: z.string().min(1).max(200),
});

export const AssistantExecuteRequestSchema = z.discriminatedUnion("type", [
  ConfirmSaleRequestSchema.extend({ type: z.literal("create_sale") }),
  ConfirmedRepaymentSchema,
  ConfirmedDirectCreditSchema,
  ConfirmedStockChangeSchema,
  ConfirmedCreateProductSchema,
  ConfirmedCreateCustomerSchema,
  ConfirmedUpdateCustomerPhoneSchema,
  ConfirmedCorrectSaleQuantitySchema,
]);

export type AssistantExecuteRequest = z.infer<typeof AssistantExecuteRequestSchema>;

export const AssistantInterpretRequestSchema = z.object({
  transcript: z.string().trim().min(1, "Transcript cannot be empty"),
  clarifications: z
    .object({
      customerId: z.string().optional(),
      productId: z.string().optional(),
      saleId: z.string().optional(),
      reason: z.string().optional(),
      phone: z.string().optional(),
      productName: z.string().optional(),
      unit: z.string().optional(),
      sellingPriceRupees: z.preprocess(
        (value) => (value === null ? undefined : value),
        z.number().nonnegative().optional()
      ),
      openingStock: z.preprocess(
        (value) => (value === null ? undefined : value),
        z.number().int().nonnegative().optional()
      ),
      createProductForStock: z.string().optional(),
      unitConfirmed: z.string().optional(),
      productSelections: z.record(z.string(), z.string()).optional(),
      priceMeanings: z.record(z.string(), z.enum(["line_total", "unit_price"])).optional(),
    })
    .optional(),
});

export type AssistantInterpretRequest = z.infer<typeof AssistantInterpretRequestSchema>;
