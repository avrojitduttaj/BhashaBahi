import crypto from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { addPaise, assertValidPaise, sumPaise } from "@/lib/money/paise";
import type { ConfirmSaleRequest } from "@/lib/validation/commands";
import type {
  ConfirmedSaleResult,
  CustomerRecord,
  DashboardSummary,
  ProductRecord,
  SaleItemInput,
  SaleSummaryRecord,
} from "./types";

export class SaleTransactionError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "SaleTransactionError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export async function listProducts(pool: Pool): Promise<ProductRecord[]> {
  const res = await pool.query(
    `SELECT id, name, normalized_name, aliases, unit, selling_price_paise,
            stock_quantity, low_stock_threshold, is_active
     FROM products
     WHERE is_active = TRUE
     ORDER BY name ASC`
  );
  return res.rows.map((r) => ({
    id: r.id,
    name: r.name,
    normalizedName: r.normalized_name,
    aliases: r.aliases ?? [],
    unit: r.unit,
    sellingPricePaise: r.selling_price_paise,
    stockQuantity: r.stock_quantity,
    lowStockThreshold: r.low_stock_threshold,
    isActive: r.is_active,
  }));
}

export async function listCustomers(pool: Pool): Promise<CustomerRecord[]> {
  const res = await pool.query(
    `SELECT c.id, c.name, c.normalized_name, c.phone,
            COALESCE(SUM(l.amount_paise), 0)::INTEGER AS outstanding_balance_paise
     FROM customers c
     LEFT JOIN credit_ledger_entries l ON l.customer_id = c.id
     GROUP BY c.id, c.name, c.normalized_name, c.phone
     ORDER BY c.name ASC`
  );
  return res.rows.map((r) => ({
    id: r.id,
    name: r.name,
    normalizedName: r.normalized_name,
    phone: r.phone,
    outstandingBalancePaise: Number(r.outstanding_balance_paise ?? 0),
  }));
}

export async function listSales(pool: Pool, limit = 25): Promise<SaleSummaryRecord[]> {
  const salesRes = await pool.query(
    `SELECT id, reference_code, customer_id, customer_name_snapshot,
            bill_total_paise, cash_received_paise, credit_created_paise, status, created_at
     FROM sales
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );

  if (salesRes.rows.length === 0) return [];

  const saleIds = salesRes.rows.map((r) => r.id);
  const itemsRes = await pool.query(
    `SELECT sale_id, product_id, product_name_snapshot, unit_snapshot,
            quantity, unit_price_paise, line_total_paise
     FROM sale_items
     WHERE sale_id = ANY($1::text[])`,
    [saleIds]
  );

  const itemsBySale = new Map<string, SaleItemInput[]>();
  for (const row of itemsRes.rows) {
    const arr = itemsBySale.get(row.sale_id) ?? [];
    arr.push({
      productId: row.product_id,
      productNameSnapshot: row.product_name_snapshot,
      unitSnapshot: row.unit_snapshot,
      quantity: row.quantity,
      unitPricePaise: row.unit_price_paise,
      lineTotalPaise: row.line_total_paise,
    });
    itemsBySale.set(row.sale_id, arr);
  }

  return salesRes.rows.map((r) => ({
    id: r.id,
    referenceCode: r.reference_code,
    customerId: r.customer_id,
    customerName: r.customer_name_snapshot,
    billTotalPaise: r.bill_total_paise,
    cashReceivedPaise: r.cash_received_paise,
    creditCreatedPaise: r.credit_created_paise,
    status: r.status,
    createdAt: new Date(r.created_at).toISOString(),
    items: itemsBySale.get(r.id) ?? [],
  }));
}

export async function getDashboardSummary(pool: Pool): Promise<DashboardSummary> {
  const todayAgg = await pool.query(
    `SELECT
       COALESCE(SUM(bill_total_paise), 0)::INTEGER AS sales_total_paise,
       COALESCE(SUM(cash_received_paise), 0)::INTEGER AS cash_from_sales_paise,
       COALESCE(SUM(credit_created_paise), 0)::INTEGER AS credit_created_paise
     FROM sales
     WHERE status = 'confirmed'
       AND created_at >= DATE_TRUNC('day', NOW())`
  );

  const repayAgg = await pool.query(
    `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS repayments_paise
     FROM payments
     WHERE payment_type = 'credit_repayment'
       AND created_at >= DATE_TRUNC('day', NOW())`
  );

  const duesAgg = await pool.query(
    `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS total_dues_paise
     FROM credit_ledger_entries`
  );

  const products = await listProducts(pool);
  const lowStockProducts = products.filter((p) => p.stockQuantity <= p.lowStockThreshold);
  const recentSales = await listSales(pool, 10);

  const row = todayAgg.rows[0] ?? {};
  return {
    periodLabel: "Today",
    salesTotalPaise: Number(row.sales_total_paise ?? 0),
    cashFromSalesPaise: Number(row.cash_from_sales_paise ?? 0),
    creditCreatedPaise: Number(row.credit_created_paise ?? 0),
    repaymentsReceivedPaise: Number(repayAgg.rows[0]?.repayments_paise ?? 0),
    totalOutstandingDuesPaise: Math.max(0, Number(duesAgg.rows[0]?.total_dues_paise ?? 0)),
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
    recentSales,
  };
}

function hashPayload(payload: ConfirmSaleRequest): string {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

/**
 * Atomically persists a confirmed sale inside a single PostgreSQL transaction.
 * Protects against duplicate submissions via idempotency_records and concurrent stock races via FOR UPDATE.
 */
export async function confirmSaleAtomic(
  pool: Pool,
  userId: string,
  request: ConfirmSaleRequest
): Promise<ConfirmedSaleResult> {
  const client: PoolClient = await pool.connect();
  const requestHash = hashPayload(request);

  try {
    await client.query("BEGIN");

    // 1. Check idempotency record
    const existingIdem = await client.query(
      `SELECT request_hash, response_json FROM idempotency_records WHERE idempotency_key = $1 FOR UPDATE`,
      [request.idempotencyKey]
    );
    if (existingIdem.rows[0]) {
      if (existingIdem.rows[0].request_hash !== requestHash) {
        throw new SaleTransactionError(
          "Idempotency key already used with different sale payload",
          409,
          "IDEMPOTENCY_CONFLICT"
        );
      }
      await client.query("COMMIT");
      const cached = existingIdem.rows[0].response_json as ConfirmedSaleResult;
      return { ...cached, idempotentReplay: true };
    }

    // 2. Resolve customer if provided
    let customerName: string | null = null;
    if (request.customerId) {
      const custRes = await client.query(
        `SELECT id, name FROM customers WHERE id = $1 LIMIT 1`,
        [request.customerId]
      );
      if (!custRes.rows[0]) {
        throw new SaleTransactionError("Customer not found in this shop", 400, "CUSTOMER_NOT_FOUND");
      }
      customerName = custRes.rows[0].name;
    }

    if (request.creditCreatedPaise > 0 && !request.customerId) {
      throw new SaleTransactionError(
        "A customer must be selected when creating credit (udhaar)",
        400,
        "CUSTOMER_REQUIRED_FOR_CREDIT"
      );
    }

    // 3. Lock & validate products, stock, and server-side line totals
    const resolvedItems: SaleItemInput[] = [];
    const lineTotals: number[] = [];

    for (const item of request.items) {
      const prodRes = await client.query(
        `SELECT id, name, unit, selling_price_paise, stock_quantity, is_active
         FROM products
         WHERE id = $1
         FOR UPDATE`,
        [item.productId]
      );
      const prod = prodRes.rows[0];
      if (!prod || !prod.is_active) {
        throw new SaleTransactionError(
          `Product ${item.productId} not found or inactive`,
          400,
          "PRODUCT_NOT_FOUND"
        );
      }

      if (prod.stock_quantity < item.quantity) {
        throw new SaleTransactionError(
          `Insufficient stock for ${prod.name}: available ${prod.stock_quantity} ${prod.unit}, requested ${item.quantity}`,
          409,
          "INSUFFICIENT_STOCK"
        );
      }

      let computedLineTotal: number;
      let resolvedUnitPrice: number | null = null;

      if (item.pricingMode === "catalogue") {
        if (prod.selling_price_paise === null || prod.selling_price_paise === undefined) {
          throw new SaleTransactionError(
            `Catalogue price is not set for ${prod.name}`,
            400,
            "MISSING_CATALOGUE_PRICE"
          );
        }
        resolvedUnitPrice = assertValidPaise(prod.selling_price_paise, "catalogue unit price");
        computedLineTotal = assertValidPaise(resolvedUnitPrice * item.quantity, "line total");
      } else if (item.pricingMode === "unit_price") {
        if (item.unitPricePaise === undefined) {
          throw new SaleTransactionError(
            `Unit price missing for ${prod.name}`,
            400,
            "MISSING_UNIT_PRICE"
          );
        }
        resolvedUnitPrice = assertValidPaise(item.unitPricePaise, "unit price");
        computedLineTotal = assertValidPaise(resolvedUnitPrice * item.quantity, "line total");
      } else {
        // line_total mode: combined line total spoken explicitly (e.g., "dono ka total 120")
        computedLineTotal = assertValidPaise(item.lineTotalPaise, "line total");
        resolvedUnitPrice =
          computedLineTotal % item.quantity === 0 ? computedLineTotal / item.quantity : null;
      }

      lineTotals.push(computedLineTotal);
      resolvedItems.push({
        productId: prod.id,
        productNameSnapshot: prod.name,
        unitSnapshot: prod.unit,
        quantity: item.quantity,
        unitPricePaise: resolvedUnitPrice,
        lineTotalPaise: computedLineTotal,
      });
    }

    // 4. Server-side bill total and payment reconciliation
    const billTotalPaise = sumPaise(lineTotals);
    const cashReceivedPaise = assertValidPaise(request.cashReceivedPaise, "cash received");
    const creditCreatedPaise = assertValidPaise(request.creditCreatedPaise, "credit created");

    if (addPaise(cashReceivedPaise, creditCreatedPaise) !== billTotalPaise) {
      throw new SaleTransactionError(
        `Payment split (${cashReceivedPaise} + ${creditCreatedPaise}) does not equal bill total (${billTotalPaise})`,
        400,
        "PAYMENT_MISMATCH"
      );
    }

    // 5. Insert sale header
    const saleId = `sale_${crypto.randomUUID()}`;
    const referenceCode = `BB-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const saleInsert = await client.query(
      `INSERT INTO sales (
         id, reference_code, customer_id, customer_name_snapshot,
         bill_total_paise, cash_received_paise, credit_created_paise,
         status, transcript, created_by_user_id, idempotency_key
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed', $8, $9, $10)
       RETURNING created_at`,
      [
        saleId,
        referenceCode,
        request.customerId,
        customerName,
        billTotalPaise,
        cashReceivedPaise,
        creditCreatedPaise,
        request.transcript,
        userId,
        request.idempotencyKey,
      ]
    );
    const createdAt = new Date(saleInsert.rows[0].created_at).toISOString();

    // 6. Insert sale items, stock movements, and deduct stock
    for (const item of resolvedItems) {
      await client.query(
        `INSERT INTO sale_items (
           id, sale_id, product_id, product_name_snapshot, unit_snapshot,
           quantity, unit_price_paise, line_total_paise
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          `sitem_${crypto.randomUUID()}`,
          saleId,
          item.productId,
          item.productNameSnapshot,
          item.unitSnapshot,
          item.quantity,
          item.unitPricePaise,
          item.lineTotalPaise,
        ]
      );

      await client.query(
        `UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = NOW() WHERE id = $2`,
        [item.quantity, item.productId]
      );

      await client.query(
        `INSERT INTO stock_movements (
           id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id
         ) VALUES ($1, $2, 'sale_out', $3, $4, $5)`,
        [`stk_${crypto.randomUUID()}`, item.productId, -item.quantity, saleId, userId]
      );
    }

    // 7. Insert cash payment record if cash > 0
    if (cashReceivedPaise > 0) {
      await client.query(
        `INSERT INTO payments (
           id, sale_id, customer_id, payment_type, amount_paise, created_by_user_id
         ) VALUES ($1, $2, $3, 'sale_cash', $4, $5)`,
        [`pay_${crypto.randomUUID()}`, saleId, request.customerId, cashReceivedPaise, userId]
      );
    }

    // 8. Insert credit ledger entry if credit > 0
    let customerNewBalancePaise: number | null = null;
    if (request.customerId) {
      if (creditCreatedPaise > 0) {
        await client.query(
          `INSERT INTO credit_ledger_entries (
             id, customer_id, sale_id, entry_type, amount_paise, note, created_by_user_id
           ) VALUES ($1, $2, $3, 'credit_sale', $4, $5, $6)`,
          [
            `led_${crypto.randomUUID()}`,
            request.customerId,
            saleId,
            creditCreatedPaise,
            `Sale ${referenceCode}`,
            userId,
          ]
        );
      }

      const balRes = await client.query(
        `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS balance
         FROM credit_ledger_entries WHERE customer_id = $1`,
        [request.customerId]
      );
      customerNewBalancePaise = Number(balRes.rows[0]?.balance ?? 0);
    }

    // 9. Audit log + idempotency record
    await client.query(
      `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
       VALUES ($1, 'confirm_sale', $2, 'committed')`,
      [userId, saleId]
    );

    const result: ConfirmedSaleResult = {
      saleId,
      referenceCode,
      customerId: request.customerId,
      customerName,
      billTotalPaise,
      cashReceivedPaise,
      creditCreatedPaise,
      items: resolvedItems,
      createdAt,
      idempotentReplay: false,
      customerNewBalancePaise,
    };

    await client.query(
      `INSERT INTO idempotency_records (idempotency_key, operation, request_hash, response_json)
       VALUES ($1, 'confirm_sale', $2, $3::jsonb)`,
      [request.idempotencyKey, requestHash, JSON.stringify(result)]
    );

    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function createProductAtomic(
  pool: Pool,
  userId: string,
  input: {
    name: string;
    unit: string;
    sellingPricePaise: number | null;
    openingStock: number;
    lowStockThreshold: number;
  },
  options?: { maxActiveProducts?: number | null }
): Promise<ProductRecord> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const norm = input.name.trim().toLowerCase();
    const dup = await client.query(
      `SELECT id FROM products WHERE normalized_name = $1 AND is_active = TRUE LIMIT 1`,
      [norm]
    );
    if (dup.rows[0]) {
      throw new SaleTransactionError(`Product "${input.name.trim()}" already exists`, 409, "DUPLICATE_PRODUCT");
    }

    const maxActive = options?.maxActiveProducts ?? null;
    if (maxActive !== null) {
      await client.query(`SELECT pg_advisory_xact_lock(hashtext('products_limit'))`);
      const countRes = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM products WHERE is_active = TRUE`
      );
      const currentCount = Number(countRes.rows[0]?.cnt ?? 0);
      if (currentCount >= maxActive) {
        throw new SaleTransactionError(
          `Starter plan limit of ${maxActive} active products reached. Upgrade to Plus for unlimited products.`,
          403,
          "PRODUCT_LIMIT_REACHED"
        );
      }
    }

    const id = `prod_${crypto.randomUUID().slice(0, 12)}`;
    const price = input.sellingPricePaise === null ? null : assertValidPaise(input.sellingPricePaise, "selling price");
    await client.query(
      `INSERT INTO products (id, name, normalized_name, aliases, unit, selling_price_paise, stock_quantity, low_stock_threshold)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, input.name.trim(), norm, [norm], input.unit.trim(), price, input.openingStock, input.lowStockThreshold]
    );

    if (input.openingStock > 0) {
      await client.query(
        `INSERT INTO stock_movements (id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id)
         VALUES ($1, $2, 'stock_in', $3, $4, $5)`,
        [`stk_${crypto.randomUUID()}`, id, input.openingStock, `opening_${id}`, userId]
      );
    }

    await client.query(
      `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
       VALUES ($1, 'create_product', $2, 'committed')`,
      [userId, id]
    );

    await client.query("COMMIT");
    return {
      id,
      name: input.name.trim(),
      normalizedName: norm,
      aliases: [norm],
      unit: input.unit.trim(),
      sellingPricePaise: price,
      stockQuantity: input.openingStock,
      lowStockThreshold: input.lowStockThreshold,
      isActive: true,
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function updateProductAtomic(
  pool: Pool,
  userId: string,
  productId: string,
  input: {
    name?: string;
    unit?: string;
    sellingPricePaise?: number | null;
    lowStockThreshold?: number;
  }
): Promise<ProductRecord> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existingRes = await client.query(
      `SELECT id, name, normalized_name, aliases, unit, selling_price_paise, stock_quantity, low_stock_threshold, is_active
       FROM products WHERE id = $1 AND is_active = TRUE FOR UPDATE`,
      [productId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new SaleTransactionError("Product not found", 404, "PRODUCT_NOT_FOUND");
    }

    const nextName = input.name !== undefined ? input.name.trim() : (existing.name as string);
    const nextNorm = nextName.toLowerCase();
    const nextUnit = input.unit !== undefined ? input.unit.trim() : (existing.unit as string);
    const nextPrice =
      input.sellingPricePaise === undefined
        ? (existing.selling_price_paise as number | null)
        : input.sellingPricePaise === null
          ? null
          : assertValidPaise(input.sellingPricePaise, "selling price");
    const nextThreshold =
      input.lowStockThreshold !== undefined ? input.lowStockThreshold : Number(existing.low_stock_threshold);

    await client.query(
      `UPDATE products
       SET name = $1, normalized_name = $2, unit = $3, selling_price_paise = $4, low_stock_threshold = $5, updated_at = NOW()
       WHERE id = $6`,
      [nextName, nextNorm, nextUnit, nextPrice, nextThreshold, productId]
    );

    await client.query(
      `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
       VALUES ($1, 'update_product', $2, 'committed')`,
      [userId, productId]
    );

    await client.query("COMMIT");
    return {
      id: existing.id,
      name: nextName,
      normalizedName: nextNorm,
      aliases: existing.aliases ?? [],
      unit: nextUnit,
      sellingPricePaise: nextPrice,
      stockQuantity: Number(existing.stock_quantity),
      lowStockThreshold: nextThreshold,
      isActive: true,
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function recordStockInAtomic(
  pool: Pool,
  userId: string,
  input: {
    idempotencyKey: string;
    productId: string;
    quantity: number;
    note?: string;
  }
): Promise<{
  movementId: string;
  productId: string;
  productName: string;
  unit: string;
  quantityAdded: number;
  newStockQuantity: number;
  idempotentReplay: boolean;
}> {
  const client = await pool.connect();
  const reqHash = crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");

  try {
    await client.query("BEGIN");

    const idem = await client.query(
      `SELECT request_hash, response_json FROM idempotency_records WHERE idempotency_key = $1 FOR UPDATE`,
      [input.idempotencyKey]
    );
    if (idem.rows[0]) {
      if (idem.rows[0].request_hash !== reqHash) {
        throw new SaleTransactionError("Idempotency conflict", 409, "IDEMPOTENCY_CONFLICT");
      }
      await client.query("COMMIT");
      return {
        ...(idem.rows[0].response_json as {
          movementId: string;
          productId: string;
          productName: string;
          unit: string;
          quantityAdded: number;
          newStockQuantity: number;
        }),
        idempotentReplay: true,
      };
    }

    const prodRes = await client.query(
      `SELECT id, name, unit, stock_quantity, is_active FROM products WHERE id = $1 FOR UPDATE`,
      [input.productId]
    );
    const prod = prodRes.rows[0];
    if (!prod || !prod.is_active) {
      throw new SaleTransactionError("Product not found", 404, "PRODUCT_NOT_FOUND");
    }

    const nextStock = Number(prod.stock_quantity) + input.quantity;
    await client.query(`UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2`, [
      nextStock,
      prod.id,
    ]);

    const movementId = `stk_${crypto.randomUUID()}`;
    const sourceRef = input.note?.trim() ? `stockin:${input.note.trim().slice(0, 60)}` : `stockin:${movementId}`;
    await client.query(
      `INSERT INTO stock_movements (id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id)
       VALUES ($1, $2, 'stock_in', $3, $4, $5)`,
      [movementId, prod.id, input.quantity, sourceRef, userId]
    );

    await client.query(
      `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
       VALUES ($1, 'stock_in', $2, 'committed')`,
      [userId, movementId]
    );

    const result = {
      movementId,
      productId: prod.id as string,
      productName: prod.name as string,
      unit: prod.unit as string,
      quantityAdded: input.quantity,
      newStockQuantity: nextStock,
      idempotentReplay: false,
    };

    await client.query(
      `INSERT INTO idempotency_records (idempotency_key, operation, request_hash, response_json)
       VALUES ($1, 'stock_in', $2, $3::jsonb)`,
      [input.idempotencyKey, reqHash, JSON.stringify(result)]
    );

    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function listStockMovements(pool: Pool, limit = 20) {
  const res = await pool.query(
    `SELECT m.id, m.product_id, p.name AS product_name, p.unit, m.movement_type, m.quantity_delta, m.source_transaction_id, m.created_at
     FROM stock_movements m
     JOIN products p ON p.id = m.product_id
     ORDER BY m.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return res.rows.map((r) => ({
    id: r.id as string,
    productId: r.product_id as string,
    productName: r.product_name as string,
    unit: r.unit as string,
    movementType: r.movement_type as string,
    quantityDelta: Number(r.quantity_delta),
    sourceTransactionId: r.source_transaction_id as string,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function createCustomerAtomic(
  pool: Pool,
  userId: string,
  input: { name: string; phone: string | null }
): Promise<CustomerRecord> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const norm = input.name.trim().toLowerCase();
    const dup = await client.query(`SELECT id FROM customers WHERE normalized_name = $1 LIMIT 1`, [norm]);
    if (dup.rows[0]) {
      throw new SaleTransactionError(`Customer "${input.name.trim()}" already exists`, 409, "DUPLICATE_CUSTOMER");
    }

    const id = `cust_${crypto.randomUUID().slice(0, 12)}`;
    await client.query(
      `INSERT INTO customers (id, name, normalized_name, phone) VALUES ($1, $2, $3, $4)`,
      [id, input.name.trim(), norm, input.phone?.trim() || null]
    );

    await client.query(
      `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
       VALUES ($1, 'create_customer', $2, 'committed')`,
      [userId, id]
    );

    await client.query("COMMIT");
    return {
      id,
      name: input.name.trim(),
      normalizedName: norm,
      phone: input.phone?.trim() || null,
      outstandingBalancePaise: 0,
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function getCustomerLedger(pool: Pool, customerId: string) {
  const custRes = await pool.query(
    `SELECT c.id, c.name, c.normalized_name, c.phone,
            COALESCE(SUM(l.amount_paise), 0)::INTEGER AS outstanding_balance_paise
     FROM customers c
     LEFT JOIN credit_ledger_entries l ON l.customer_id = c.id
     WHERE c.id = $1
     GROUP BY c.id, c.name, c.normalized_name, c.phone`,
    [customerId]
  );
  const c = custRes.rows[0];
  if (!c) return null;

  const ledgerRes = await pool.query(
    `SELECT id, sale_id, entry_type, amount_paise, note, created_at
     FROM credit_ledger_entries
     WHERE customer_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [customerId]
  );

  return {
    customer: {
      id: c.id as string,
      name: c.name as string,
      normalizedName: c.normalized_name as string,
      phone: (c.phone as string | null) ?? null,
      outstandingBalancePaise: Number(c.outstanding_balance_paise ?? 0),
    },
    entries: ledgerRes.rows.map((r) => ({
      id: r.id as string,
      saleId: (r.sale_id as string | null) ?? null,
      entryType: r.entry_type as "credit_sale" | "repayment",
      amountPaise: Number(r.amount_paise),
      note: (r.note as string | null) ?? null,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}

export async function recordRepaymentAtomic(
  pool: Pool,
  userId: string,
  input: {
    idempotencyKey: string;
    customerId: string;
    amountPaise: number;
    note?: string;
  }
): Promise<{
  paymentId: string;
  customerId: string;
  customerName: string;
  amountPaise: number;
  remainingBalancePaise: number;
  idempotentReplay: boolean;
}> {
  const client = await pool.connect();
  const reqHash = crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");

  try {
    await client.query("BEGIN");

    const idem = await client.query(
      `SELECT request_hash, response_json FROM idempotency_records WHERE idempotency_key = $1 FOR UPDATE`,
      [input.idempotencyKey]
    );
    if (idem.rows[0]) {
      if (idem.rows[0].request_hash !== reqHash) {
        throw new SaleTransactionError("Idempotency conflict", 409, "IDEMPOTENCY_CONFLICT");
      }
      await client.query("COMMIT");
      return {
        ...(idem.rows[0].response_json as {
          paymentId: string;
          customerId: string;
          customerName: string;
          amountPaise: number;
          remainingBalancePaise: number;
        }),
        idempotentReplay: true,
      };
    }

    const custRes = await client.query(`SELECT id, name FROM customers WHERE id = $1 FOR UPDATE`, [
      input.customerId,
    ]);
    const cust = custRes.rows[0];
    if (!cust) {
      throw new SaleTransactionError("Customer not found in this shop", 404, "CUSTOMER_NOT_FOUND");
    }

    const amountPaise = assertValidPaise(input.amountPaise, "repayment amount");
    if (amountPaise <= 0) {
      throw new SaleTransactionError("Repayment amount must be greater than zero", 400, "INVALID_REPAYMENT_AMOUNT");
    }

    const balRes = await client.query(
      `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS bal FROM credit_ledger_entries WHERE customer_id = $1`,
      [cust.id]
    );
    const currentBalance = Number(balRes.rows[0]?.bal ?? 0);

    if (currentBalance <= 0) {
      throw new SaleTransactionError(
        `${cust.name} has no outstanding udhaar balance to repay`,
        400,
        "NO_OUTSTANDING_BALANCE"
      );
    }
    if (amountPaise > currentBalance) {
      throw new SaleTransactionError(
        `Repayment exceeds outstanding balance for ${cust.name}`,
        400,
        "EXCESSIVE_REPAYMENT"
      );
    }

    const paymentId = `pay_${crypto.randomUUID()}`;
    const ledgerId = `led_${crypto.randomUUID()}`;

    await client.query(
      `INSERT INTO payments (id, sale_id, customer_id, payment_type, amount_paise, created_by_user_id)
       VALUES ($1, NULL, $2, 'credit_repayment', $3, $4)`,
      [paymentId, cust.id, amountPaise, userId]
    );

    await client.query(
      `INSERT INTO credit_ledger_entries (id, customer_id, sale_id, entry_type, amount_paise, note, created_by_user_id)
       VALUES ($1, $2, NULL, 'repayment', $3, $4, $5)`,
      [ledgerId, cust.id, -amountPaise, input.note?.trim() || "Customer repayment", userId]
    );

    const remainingBalancePaise = currentBalance - amountPaise;

    await client.query(
      `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
       VALUES ($1, 'record_repayment', $2, 'committed')`,
      [userId, paymentId]
    );

    const result = {
      paymentId,
      customerId: cust.id as string,
      customerName: cust.name as string,
      amountPaise,
      remainingBalancePaise,
      idempotentReplay: false,
    };

    await client.query(
      `INSERT INTO idempotency_records (idempotency_key, operation, request_hash, response_json)
       VALUES ($1, 'record_repayment', $2, $3::jsonb)`,
      [input.idempotencyKey, reqHash, JSON.stringify(result)]
    );

    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function listRepayments(pool: Pool, limit = 25) {
  const res = await pool.query(
    `SELECT p.id, p.customer_id, c.name AS customer_name, p.amount_paise, p.created_at
     FROM payments p
     LEFT JOIN customers c ON c.id = p.customer_id
     WHERE p.payment_type = 'credit_repayment'
     ORDER BY p.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return res.rows.map((r) => ({
    id: r.id as string,
    customerId: (r.customer_id as string | null) ?? null,
    customerName: (r.customer_name as string | null) ?? "Customer",
    amountPaise: Number(r.amount_paise),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}
