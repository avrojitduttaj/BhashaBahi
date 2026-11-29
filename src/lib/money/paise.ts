/**
 * Exact monetary arithmetic using integer paise (1 INR = 100 paise).
 * Never uses binary floating-point arithmetic for financial totals.
 */

export type MoneyPaise = number;

export const MAX_SAFE_PAISE = 100_000_000_00; // ₹100 crore in paise

export function assertValidPaise(value: number, label = "amount"): MoneyPaise {
  if (!Number.isInteger(value) || !Number.isSafeInteger(value)) {
    throw new Error(`Invalid ${label}: must be an integer number of paise`);
  }
  if (value < 0 || value > MAX_SAFE_PAISE) {
    throw new Error(`Invalid ${label}: out of permitted range`);
  }
  return value;
}

export function rupeesToPaise(rupees: number | string): MoneyPaise {
  const str = typeof rupees === "number" ? rupees.toString() : rupees.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    throw new Error(`Invalid rupee amount: "${str}"`);
  }
  const [wholePart = "0", fracPart = ""] = str.split(".");
  const whole = Number.parseInt(wholePart, 10);
  const frac = Number.parseInt(fracPart.padEnd(2, "0"), 10);
  return assertValidPaise(whole * 100 + frac, "rupee conversion");
}

export function addPaise(a: MoneyPaise, b: MoneyPaise): MoneyPaise {
  return assertValidPaise(assertValidPaise(a) + assertValidPaise(b), "sum");
}

export function subtractPaise(a: MoneyPaise, b: MoneyPaise): MoneyPaise {
  const va = assertValidPaise(a, "minuend");
  const vb = assertValidPaise(b, "subtrahend");
  if (vb > va) {
    throw new Error("Subtraction result cannot be negative");
  }
  return va - vb;
}

export function multiplyPaiseByInt(unitPricePaise: MoneyPaise, quantity: number): MoneyPaise {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Quantity must be a positive integer");
  }
  return assertValidPaise(assertValidPaise(unitPricePaise, "unit price") * quantity, "line total");
}

export function sumPaise(values: readonly MoneyPaise[]): MoneyPaise {
  let total = 0;
  for (const v of values) {
    total = addPaise(total, v);
  }
  return total;
}

export function formatINR(paise: number, options?: { showZeroPaise?: boolean }): string {
  const isNegative = paise < 0;
  const abs = Math.abs(Math.trunc(paise));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedWhole = whole.toLocaleString("en-IN");

  let result: string;
  if (rem === 0 && !options?.showZeroPaise) {
    result = `₹${formattedWhole}`;
  } else {
    result = `₹${formattedWhole}.${String(rem).padStart(2, "0")}`;
  }

  return isNegative ? `-${result}` : result;
}
