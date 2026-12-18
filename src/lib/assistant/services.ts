import crypto from "node:crypto";
import type { Pool } from "pg";
import { SaleTransactionError } from "@/lib/db/shop-repo";
import { assertValidPaise, multiplyPaiseByInt } from "@/lib/money/paise";
import type { AssistantExecuteRequest, ReportPeriod } from "./schemas";

function periodWhereSql(period: ReportPeriod, column = "created_at"): string {
  if (period === "today") {
    return `${column} >= DATE_TRUNC('day', NOW())`;
  }
  if (period === "yesterday") {
    return `${column} >= DATE_TRUNC('day', NOW() - INTERVAL '1 day') AND ${column} < DATE_TRUNC('day', NOW())`;
  }
  return `${column} >= DATE_TRUNC('month', NOW())`;
}

function hashReq(req: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(req)).digest("hex");
}

export async function queryHisaabByPeriod(pool: Pool, period: ReportPeriod) {
  const salesWhere = periodWhereSql(period, "created_at");
  const payWhere = periodWhereSql(period, "created_at");

  const salesRes = await pool.query(
    `SELECT
       COUNT(*)::INTEGER AS bill_count,
       COALESCE(SUM(bill_total_paise), 0)::INTEGER AS sales_total_paise,
       COALESCE(SUM(cash_received_paise), 0)::INTEGER AS cash_from_sales_paise,
       COALESCE(SUM(credit_created_paise), 0)::INTEGER AS credit_created_paise
     FROM sales
     WHERE status = 'confirmed' AND ${salesWhere}`
  );

  const repayRes = await pool.query(
    `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS repayments_received_paise
     FROM payments
     WHERE payment_type = 'credit_repayment' AND ${payWhere}`
  );

  const duesRes = await pool.query(
    `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS total_outstanding_dues_paise
     FROM credit_ledger_entries`
  );

  const s = salesRes.rows[0] ?? {};
  return {
    period,
    billCount: Number(s.bill_count ?? 0),
    salesTotalPaise: Number(s.sales_total_paise ?? 0),
    cashFromSalesPaise: Number(s.cash_from_sales_paise ?? 0),
    creditCreatedPaise: Number(s.credit_created_paise ?? 0),
    repaymentsReceivedPaise: Number(repayRes.rows[0]?.repayments_received_paise ?? 0),
    totalOutstandingDuesPaise: Math.max(0, Number(duesRes.rows[0]?.total_outstanding_dues_paise ?? 0)),
  };
}

export async function queryCustomerKhataDetail(pool: Pool, customerId: string) {
  const custRes = await pool.query(
    `SELECT c.id, c.name, c.phone,
            COALESCE(SUM(l.amount_paise), 0)::INTEGER AS outstanding_balance_paise
     FROM customers c
     LEFT JOIN credit_ledger_entries l ON l.customer_id = c.id
     WHERE c.id = $1
     GROUP BY c.id, c.name, c.phone`,
    [customerId]
  );
  const customer = custRes.rows[0];
  if (!customer) return null;

  const salesRes = await pool.query(
    `SELECT id, reference_code, bill_total_paise, cash_received_paise, credit_created_paise, status, created_at
     FROM sales
     WHERE customer_id = $1
     ORDER BY created_at DESC
     LIMIT 5`,
    [customerId]
  );

  const ledgerRes = await pool.query(
    `SELECT id, entry_type, amount_paise, note, created_at
     FROM credit_ledger_entries
     WHERE customer_id = $1
     ORDER BY created_at DESC
     LIMIT 8`,
    [customerId]
  );

  return {
    customer: {
      id: customer.id as string,
      name: customer.name as string,
      phone: (customer.phone as string | null) ?? null,
      outstandingBalancePaise: Number(customer.outstanding_balance_paise ?? 0),
    },
    recentSales: salesRes.rows.map((r) => ({
      id: r.id as string,
      referenceCode: r.reference_code as string,
      billTotalPaise: Number(r.bill_total_paise),
      cashReceivedPaise: Number(r.cash_received_paise),
      creditCreatedPaise: Number(r.credit_created_paise),
      status: r.status as string,
      createdAt: new Date(r.created_at).toISOString(),
    })),
    recentLedger: ledgerRes.rows.map((r) => ({
      id: r.id as string,
      entryType: r.entry_type as string,
      amountPaise: Number(r.amount_paise),
      note: (r.note as string | null) ?? null,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}

export async function queryTopCreditCustomer(pool: Pool) {
  const res = await pool.query(
    `SELECT c.id, c.name, COALESCE(SUM(l.amount_paise), 0)::INTEGER AS balance_paise
     FROM customers c
     LEFT JOIN credit_ledger_entries l ON l.customer_id = c.id
     GROUP BY c.id, c.name
     HAVING COALESCE(SUM(l.amount_paise), 0) > 0
     ORDER BY balance_paise DESC
     LIMIT 3`
  );
  return res.rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    outstandingBalancePaise: Number(r.balance_paise),
  }));
}

export async function queryStockMovementsByPeriod(pool: Pool, period: ReportPeriod) {
  const res = await pool.query(
    `SELECT m.id, p.name AS product_name, p.unit, m.movement_type, m.quantity_delta, m.created_at
     FROM stock_movements m
     JOIN products p ON p.id = m.product_id
     WHERE ${periodWhereSql(period, "m.created_at")}
     ORDER BY m.created_at DESC
     LIMIT 15`
  );
  return res.rows.map((r) => ({
    id: r.id as string,
    productName: r.product_name as string,
    unit: r.unit as string,
    movementType: r.movement_type as string,
    quantityDelta: Number(r.quantity_delta),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function queryTransactionsFiltered(
  pool: Pool,
  opts: { customerId?: string; period?: ReportPeriod; limit?: number }
) {
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (opts.customerId) {
    params.push(opts.customerId);
    conditions.push(`customer_id = $${params.length}`);
  }
  if (opts.period) {
    conditions.push(periodWhereSql(opts.period, "created_at"));
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  params.push(opts.limit ?? 10);

  const res = await pool.query(
    `SELECT id, reference_code, customer_id, customer_name_snapshot,
            bill_total_paise, cash_received_paise, credit_created_paise, status, created_at
     FROM sales
     ${where}
     ORDER BY created_at DESC
     LIMIT $${params.length}`,
    params
  );

  return res.rows.map((r) => ({
    id: r.id as string,
    referenceCode: r.reference_code as string,
    customerId: (r.customer_id as string | null) ?? null,
    customerName: (r.customer_name_snapshot as string | null) ?? null,
    billTotalPaise: Number(r.bill_total_paise),
    cashReceivedPaise: Number(r.cash_received_paise),
    creditCreatedPaise: Number(r.credit_created_paise),
    status: r.status as string,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function executeAssistantMutationAtomic(
  pool: Pool,
  userId: string,
  req: Exclude<AssistantExecuteRequest, { type: "create_sale" }>,
  options?: { maxActiveProducts?: number | null }
) {
  const client = await pool.connect();
  const reqHash = hashReq(req);

  try {
    await client.query("BEGIN");

    const idem = await client.query(
      `SELECT request_hash, response_json FROM idempotency_records WHERE idempotency_key = $1 FOR UPDATE`,
      [req.idempotencyKey]
    );
    if (idem.rows[0]) {
      if (idem.rows[0].request_hash !== reqHash) {
        throw new SaleTransactionError("Idempotency conflict", 409, "IDEMPOTENCY_CONFLICT");
      }
      await client.query("COMMIT");
      return { ...(idem.rows[0].response_json as Record<string, unknown>), idempotentReplay: true };
    }

    let result: Record<string, unknown>;

    if (req.type === "record_repayment") {
      const custRes = await client.query(`SELECT id, name FROM customers WHERE id = $1 FOR UPDATE`, [
        req.customerId,
      ]);
      const cust = custRes.rows[0];
      if (!cust) throw new SaleTransactionError("Customer not found", 404, "CUSTOMER_NOT_FOUND");

      const amountPaise = assertValidPaise(req.amountPaise, "repayment amount");
      const balBeforeRes = await client.query(
        `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS bal FROM credit_ledger_entries WHERE customer_id = $1`,
        [cust.id]
      );
      const currentBalance = Number(balBeforeRes.rows[0]?.bal ?? 0);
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
        [
          ledgerId,
          cust.id,
          -amountPaise,
          `Repayment (${req.paymentMethod})`,
          userId,
        ]
      );

      const balRes = await client.query(
        `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS bal FROM credit_ledger_entries WHERE customer_id = $1`,
        [cust.id]
      );

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome) VALUES ($1, 'record_repayment', $2, 'committed')`,
        [userId, paymentId]
      );

      result = {
        type: "record_repayment",
        paymentId,
        customerName: cust.name,
        amountPaise,
        paymentMethod: req.paymentMethod,
        remainingBalancePaise: Number(balRes.rows[0]?.bal ?? 0),
        idempotentReplay: false,
      };
    } else if (req.type === "add_customer_credit") {
      const custRes = await client.query(`SELECT id, name FROM customers WHERE id = $1 FOR UPDATE`, [
        req.customerId,
      ]);
      const cust = custRes.rows[0];
      if (!cust) throw new SaleTransactionError("Customer not found", 404, "CUSTOMER_NOT_FOUND");

      const amountPaise = assertValidPaise(req.amountPaise, "credit amount");
      const ledgerId = `led_${crypto.randomUUID()}`;

      await client.query(
        `INSERT INTO credit_ledger_entries (id, customer_id, sale_id, entry_type, amount_paise, note, created_by_user_id)
         VALUES ($1, $2, NULL, 'credit_sale', $3, $4, $5)`,
        [ledgerId, cust.id, amountPaise, req.note ?? "Direct udhaar entry via voice", userId]
      );

      const balRes = await client.query(
        `SELECT COALESCE(SUM(amount_paise), 0)::INTEGER AS bal FROM credit_ledger_entries WHERE customer_id = $1`,
        [cust.id]
      );

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome) VALUES ($1, 'add_customer_credit', $2, 'committed')`,
        [userId, ledgerId]
      );

      result = {
        type: "add_customer_credit",
        ledgerId,
        customerName: cust.name,
        amountPaise,
        newBalancePaise: Number(balRes.rows[0]?.bal ?? 0),
        idempotentReplay: false,
      };
    } else if (req.type === "add_stock" || req.type === "adjust_stock") {
      const prodRes = await client.query(
        `SELECT id, name, unit, stock_quantity FROM products WHERE id = $1 FOR UPDATE`,
        [req.productId]
      );
      const prod = prodRes.rows[0];
      if (!prod) throw new SaleTransactionError("Product not found", 404, "PRODUCT_NOT_FOUND");

      const nextStock = Number(prod.stock_quantity) + req.quantityDelta;
      if (nextStock < 0) {
        throw new SaleTransactionError(
          `Insufficient stock for ${prod.name}: available ${prod.stock_quantity} ${prod.unit}`,
          409,
          "INSUFFICIENT_STOCK"
        );
      }

      await client.query(
        `UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2`,
        [nextStock, prod.id]
      );

      const stkId = `stk_${crypto.randomUUID()}`;
      const movementType = req.type === "add_stock" ? "stock_in" : "adjustment";

      await client.query(
        `INSERT INTO stock_movements (id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [stkId, prod.id, movementType, req.quantityDelta, `voice_${stkId}`, userId]
      );

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome) VALUES ($1, $2, $3, 'committed')`,
        [userId, req.type, stkId]
      );

      result = {
        type: req.type,
        movementId: stkId,
        productName: prod.name,
        unit: prod.unit,
        quantityDelta: req.quantityDelta,
        newStockQuantity: nextStock,
        reason: req.reason,
        idempotentReplay: false,
      };
    } else if (req.type === "create_product") {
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
      const prodId = `prod_${crypto.randomUUID().slice(0, 8)}`;
      const norm = req.name.toLowerCase().trim();
      await client.query(
        `INSERT INTO products (id, name, normalized_name, aliases, unit, selling_price_paise, stock_quantity, low_stock_threshold)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          prodId,
          req.name,
          norm,
          [norm],
          req.unit,
          req.sellingPricePaise,
          req.openingStock,
          req.lowStockThreshold,
        ]
      );

      if (req.openingStock > 0) {
        await client.query(
          `INSERT INTO stock_movements (id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id)
           VALUES ($1, $2, 'stock_in', $3, $4, $5)`,
          [`stk_${crypto.randomUUID()}`, prodId, req.openingStock, `opening_${prodId}`, userId]
        );
      }

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome) VALUES ($1, 'create_product', $2, 'committed')`,
        [userId, prodId]
      );

      result = {
        type: "create_product",
        productId: prodId,
        name: req.name,
        unit: req.unit,
        sellingPricePaise: req.sellingPricePaise,
        openingStock: req.openingStock,
        idempotentReplay: false,
      };
    } else if (req.type === "create_customer") {
      const custId = `cust_${crypto.randomUUID().slice(0, 8)}`;
      await client.query(
        `INSERT INTO customers (id, name, normalized_name, phone) VALUES ($1, $2, $3, $4)`,
        [custId, req.name, req.name.toLowerCase().trim(), req.phone ?? null]
      );

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome) VALUES ($1, 'create_customer', $2, 'committed')`,
        [userId, custId]
      );

      result = {
        type: "create_customer",
        customerId: custId,
        name: req.name,
        phone: req.phone ?? null,
        idempotentReplay: false,
      };
    } else if (req.type === "update_customer_phone") {
      const res = await client.query(
        `UPDATE customers SET phone = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, phone`,
        [req.phone, req.customerId]
      );
      if (!res.rows[0]) throw new SaleTransactionError("Customer not found", 404, "CUSTOMER_NOT_FOUND");

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome) VALUES ($1, 'update_customer_phone', $2, 'committed')`,
        [userId, req.customerId]
      );

      result = {
        type: "update_customer_phone",
        customerId: res.rows[0].id,
        name: res.rows[0].name,
        phone: res.rows[0].phone,
        idempotentReplay: false,
      };
    } else if (req.type === "correct_sale_quantity") {
      // Auditable bill quantity correction: void original sale + create replacement sale
      const origRes = await client.query(
        `SELECT id, reference_code, customer_id, customer_name_snapshot,
                bill_total_paise, cash_received_paise, credit_created_paise, status
         FROM sales WHERE id = $1 FOR UPDATE`,
        [req.originalSaleId]
      );
      const orig = origRes.rows[0];
      if (!orig) throw new SaleTransactionError("Original bill not found", 404, "SALE_NOT_FOUND");
      if (orig.status !== "confirmed") {
        throw new SaleTransactionError("Only confirmed bills can be corrected", 409, "SALE_NOT_CONFIRMED");
      }

      const itemsRes = await client.query(
        `SELECT id, product_id, product_name_snapshot, unit_snapshot, quantity, unit_price_paise, line_total_paise
         FROM sale_items WHERE sale_id = $1`,
        [orig.id]
      );
      const targetItem = itemsRes.rows.find((r) => r.product_id === req.productId);
      if (!targetItem) {
        throw new SaleTransactionError("Product not found in the selected bill", 400, "ITEM_NOT_IN_SALE");
      }

      const unitPricePaise =
        targetItem.unit_price_paise !== null
          ? Number(targetItem.unit_price_paise)
          : Math.round(Number(targetItem.line_total_paise) / Number(targetItem.quantity));

      // Void original sale (preserve history!)
      await client.query(`UPDATE sales SET status = 'voided' WHERE id = $1`, [orig.id]);

      // Reverse original stock deductions
      for (const it of itemsRes.rows) {
        await client.query(
          `UPDATE products SET stock_quantity = stock_quantity + $1, updated_at = NOW() WHERE id = $2`,
          [it.quantity, it.product_id]
        );
        await client.query(
          `INSERT INTO stock_movements (id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id)
           VALUES ($1, $2, 'adjustment', $3, $4, $5)`,
          [`stk_${crypto.randomUUID()}`, it.product_id, Number(it.quantity), orig.id, userId]
        );
      }

      // Reverse original credit if any
      if (orig.customer_id && Number(orig.credit_created_paise) > 0) {
        await client.query(
          `INSERT INTO credit_ledger_entries (id, customer_id, sale_id, entry_type, amount_paise, note, created_by_user_id)
           VALUES ($1, $2, $3, 'repayment', $4, $5, $6)`,
          [
            `led_${crypto.randomUUID()}`,
            orig.customer_id,
            orig.id,
            -Number(orig.credit_created_paise),
            `Void reversal for ${orig.reference_code}`,
            userId,
          ]
        );
      }

      // Create replacement sale with corrected quantity
      const newItems = itemsRes.rows.map((it) => {
        if (it.product_id === req.productId) {
          const newLine = multiplyPaiseByInt(unitPricePaise, req.newQuantity);
          return {
            productId: it.product_id as string,
            name: it.product_name_snapshot as string,
            unit: it.unit_snapshot as string,
            quantity: req.newQuantity,
            unitPricePaise,
            lineTotalPaise: newLine,
          };
        }
        return {
          productId: it.product_id as string,
          name: it.product_name_snapshot as string,
          unit: it.unit_snapshot as string,
          quantity: Number(it.quantity),
          unitPricePaise: it.unit_price_paise !== null ? Number(it.unit_price_paise) : null,
          lineTotalPaise: Number(it.line_total_paise),
        };
      });

      const newTotal = newItems.reduce((s, x) => s + x.lineTotalPaise, 0);
      const newCash = Math.min(Number(orig.cash_received_paise), newTotal);
      const newCredit = newTotal - newCash;

      if (newCredit > 0 && !orig.customer_id) {
        throw new SaleTransactionError("Customer required for credit", 400, "CUSTOMER_REQUIRED_FOR_CREDIT");
      }

      // Check & deduct stock for replacement items
      for (const it of newItems) {
        const pRes = await client.query(`SELECT stock_quantity, name FROM products WHERE id = $1 FOR UPDATE`, [
          it.productId,
        ]);
        const avail = Number(pRes.rows[0]?.stock_quantity ?? 0);
        if (avail < it.quantity) {
          throw new SaleTransactionError(
            `Insufficient stock for ${it.name}: available ${avail}, needed ${it.quantity}`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
      }

      const newSaleId = `sale_${crypto.randomUUID()}`;
      const newRef = `BB-CORR-${Date.now().toString(36).toUpperCase()}`;

      await client.query(
        `INSERT INTO sales (
           id, reference_code, customer_id, customer_name_snapshot,
           bill_total_paise, cash_received_paise, credit_created_paise,
           status, transcript, created_by_user_id, idempotency_key
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed', $8, $9, $10)`,
        [
          newSaleId,
          newRef,
          orig.customer_id,
          orig.customer_name_snapshot,
          newTotal,
          newCash,
          newCredit,
          req.transcript,
          userId,
          `corr_${req.idempotencyKey}`,
        ]
      );

      for (const it of newItems) {
        await client.query(
          `INSERT INTO sale_items (id, sale_id, product_id, product_name_snapshot, unit_snapshot, quantity, unit_price_paise, line_total_paise)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            `sitem_${crypto.randomUUID()}`,
            newSaleId,
            it.productId,
            it.name,
            it.unit,
            it.quantity,
            it.unitPricePaise,
            it.lineTotalPaise,
          ]
        );
        await client.query(
          `UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = NOW() WHERE id = $2`,
          [it.quantity, it.productId]
        );
        await client.query(
          `INSERT INTO stock_movements (id, product_id, movement_type, quantity_delta, source_transaction_id, created_by_user_id)
           VALUES ($1, $2, 'sale_out', $3, $4, $5)`,
          [`stk_${crypto.randomUUID()}`, it.productId, -it.quantity, newSaleId, userId]
        );
      }

      if (orig.customer_id && newCredit > 0) {
        await client.query(
          `INSERT INTO credit_ledger_entries (id, customer_id, sale_id, entry_type, amount_paise, note, created_by_user_id)
           VALUES ($1, $2, $3, 'credit_sale', $4, $5, $6)`,
          [
            `led_${crypto.randomUUID()}`,
            orig.customer_id,
            newSaleId,
            newCredit,
            `Corrected sale ${newRef} (replaces ${orig.reference_code})`,
            userId,
          ]
        );
      }

      await client.query(
        `INSERT INTO shop_audit_logs (actor_user_id, action, target_id, outcome)
         VALUES ($1, 'correct_sale_quantity', $2, 'committed')`,
        [userId, `${orig.id}->${newSaleId}`]
      );

      result = {
        type: "correct_sale_quantity",
        voidedReferenceCode: orig.reference_code,
        newSaleId,
        newReferenceCode: newRef,
        newBillTotalPaise: newTotal,
        reason: req.reason,
        idempotentReplay: false,
      };
    } else {
      throw new SaleTransactionError("Unsupported mutation type", 400, "UNSUPPORTED_MUTATION");
    }

    await client.query(
      `INSERT INTO idempotency_records (idempotency_key, operation, request_hash, response_json)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [req.idempotencyKey, req.type, reqHash, JSON.stringify(result)]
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
