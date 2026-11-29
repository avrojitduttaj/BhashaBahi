import { z } from "zod";

export const CommandTypeSchema = z.enum([
  "create_sale",
  "create_product",
  "update_product",
  "add_stock",
  "check_inventory",
  "check_low_stock",
  "record_repayment",
]);

export type CommandType = z.infer<typeof CommandTypeSchema>;

export const PriceMeaningSchema = z.enum(["line_total", "unit_price", "catalogue", "ambiguous"]);
export type PriceMeaning = z.infer<typeof PriceMeaningSchema>;

export const ParsedSaleItemSchema = z.object({
  rawProductText: z.string().min(1),
  quantity: z.number().int().positive(),
  unit: z.string().min(1).optional(),
  spokenAmountPaise: z.number().int().nonnegative().optional(),
  priceMeaning: PriceMeaningSchema,
});

export const CreateSaleCommandSchema = z.object({
  type: z.literal("create_sale"),
  transcript: z.string().min(1),
  customerName: z.string().min(1).optional(),
  items: z.array(ParsedSaleItemSchema).min(1),
  cashReceivedPaise: z.number().int().nonnegative().optional(),
  remainderAsCredit: z.boolean().default(false),
});

export const CreateProductCommandSchema = z.object({
  type: z.literal("create_product"),
  transcript: z.string().min(1),
  name: z.string().min(1),
  unit: z.string().min(1),
  sellingPricePaise: z.number().int().nonnegative(),
  openingStock: z.number().int().nonnegative().default(0),
});

export const UpdateProductCommandSchema = z.object({
  type: z.literal("update_product"),
  transcript: z.string().min(1),
  productName: z.string().min(1),
  sellingPricePaise: z.number().int().nonnegative().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
});

export const AddStockCommandSchema = z.object({
  type: z.literal("add_stock"),
  transcript: z.string().min(1),
  productName: z.string().min(1),
  quantity: z.number().int().positive(),
  unit: z.string().min(1).optional(),
});

export const CheckInventoryCommandSchema = z.object({
  type: z.literal("check_inventory"),
  transcript: z.string().min(1),
  productName: z.string().min(1),
});

export const CheckLowStockCommandSchema = z.object({
  type: z.literal("check_low_stock"),
  transcript: z.string().min(1),
});

export const RecordRepaymentCommandSchema = z.object({
  type: z.literal("record_repayment"),
  transcript: z.string().min(1),
  customerName: z.string().min(1),
  amountPaise: z.number().int().positive(),
});

export const ParsedCommandSchema = z.discriminatedUnion("type", [
  CreateSaleCommandSchema,
  CreateProductCommandSchema,
  UpdateProductCommandSchema,
  AddStockCommandSchema,
  CheckInventoryCommandSchema,
  CheckLowStockCommandSchema,
  RecordRepaymentCommandSchema,
]);

export type ParsedCommand = z.infer<typeof ParsedCommandSchema>;
export type CreateSaleCommand = z.infer<typeof CreateSaleCommandSchema>;

export const InterpretRequestSchema = z.object({
  transcript: z.string().trim().min(1, "Transcript cannot be empty"),
  clarifications: z
    .object({
      customerId: z.string().optional(),
      productSelections: z.record(z.string(), z.string()).optional(),
      priceMeanings: z.record(z.string(), z.enum(["line_total", "unit_price"])).optional(),
      overrideUnitPricesPaise: z.record(z.string(), z.number().int().nonnegative()).optional(),
    })
    .optional(),
});

export type InterpretRequest = z.infer<typeof InterpretRequestSchema>;

export const ConfirmSaleItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  pricingMode: z.enum(["line_total", "unit_price", "catalogue"]),
  unitPricePaise: z.number().int().nonnegative().optional(),
  lineTotalPaise: z.number().int().nonnegative(),
});

export const ConfirmSaleRequestSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  transcript: z.string().min(1),
  customerId: z.string().min(1).nullable(),
  items: z.array(ConfirmSaleItemSchema).min(1),
  cashReceivedPaise: z.number().int().nonnegative(),
  creditCreatedPaise: z.number().int().nonnegative(),
});

export type ConfirmSaleRequest = z.infer<typeof ConfirmSaleRequestSchema>;
