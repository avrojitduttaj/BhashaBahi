/**
 * Startup environment validation and deployment mode helpers.
 * Fails closed in production when required secrets or database URLs are missing.
 */

export function getAppEnv(): string {
  return (process.env.APP_ENV || process.env.NODE_ENV || "development").trim().toLowerCase();
}

export function isProductionDeployment(): boolean {
  const appEnv = getAppEnv();
  return process.env.NODE_ENV === "production" && appEnv === "production";
}

export function isDemoAuthAllowed(): boolean {
  if (isProductionDeployment()) {
    return false;
  }
  return process.env.ALLOW_DEMO_AUTH !== "false";
}

export function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return isProductionDeployment();
}

export interface EnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateEnvironmentConfig(): EnvValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const prod = isProductionDeployment();

  const routerMode = process.env.DATABASE_ROUTER_MODE || "database-per-shop";
  if (routerMode !== "database-per-shop") {
    errors.push(`DATABASE_ROUTER_MODE must be "database-per-shop" (got "${routerMode}").`);
  }

  const controlUrl = process.env.CONTROL_DATABASE_URL?.trim();
  if (prod && (!controlUrl || !controlUrl.startsWith("postgres"))) {
    errors.push("CONTROL_DATABASE_URL must be configured with a valid PostgreSQL URI in production.");
  }

  const sessionSecret = process.env.SESSION_SECRET?.trim();
  if (prod) {
    if (!sessionSecret || sessionSecret.length < 32) {
      errors.push("SESSION_SECRET must be at least 32 characters in production.");
    }
    if (sessionSecret && sessionSecret.includes("local-docker-dev-only")) {
      errors.push("SESSION_SECRET must not use the local development default in production.");
    }
  } else if (!sessionSecret || sessionSecret.length < 16) {
    warnings.push("SESSION_SECRET not set; using ephemeral in-memory development secret.");
  }

  if (!process.env.WISPR_FLOW_API_KEY?.trim()) {
    warnings.push("WISPR_FLOW_API_KEY is unset; voice input will use browser speech or editable text fallback.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function assertValidProductionEnv(): void {
  const result = validateEnvironmentConfig();
  if (!result.valid) {
    throw new Error(`Invalid environment configuration:\n- ${result.errors.join("\n- ")}`);
  }
}
