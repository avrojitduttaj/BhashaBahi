import { formatINR } from "@/lib/money/paise";

export type PlanKey = "starter" | "plus";
export type BillingInterval = "monthly";

export interface PlanDefinition {
  key: PlanKey;
  name: string;
  tagline: string;
  pricePaise: number;
  interval: BillingInterval;
  trialDays: number;
  highlighted: boolean;
  limits: {
    maxTeamMembers: number;
    maxActiveProducts: number | null; // null = unlimited
    universalAssistant: boolean;
    serverVoiceProxy: boolean;
  };
  features: string[];
}

export const TRIAL_DAYS = 30;

export const PLAN_CATALOGUE: Record<PlanKey, PlanDefinition> = {
  starter: {
    key: "starter",
    name: "Starter",
    tagline: "For single-counter kirana and retail shops",
    pricePaise: 9900, // ₹99/month
    interval: "monthly",
    trialDays: TRIAL_DAYS,
    highlighted: false,
    limits: {
      maxTeamMembers: 1,
      maxActiveProducts: 250,
      universalAssistant: false,
      serverVoiceProxy: false,
    },
    features: [
      "1 shop owner account",
      "Up to 250 active products in stock",
      "Unlimited daily sales & customer khata",
      "Cash, udhaar & split-payment tracking",
      "Editable transcript + browser voice input",
      "Isolated per-shop database & data export",
    ],
  },
  plus: {
    key: "plus",
    name: "Plus",
    tagline: "For busy counters with staff and full voice tools",
    pricePaise: 19900, // ₹199/month
    interval: "monthly",
    trialDays: TRIAL_DAYS,
    highlighted: true,
    limits: {
      maxTeamMembers: 3,
      maxActiveProducts: null,
      universalAssistant: true,
      serverVoiceProxy: true,
    },
    features: [
      "Up to 3 team members (owner, manager, staff)",
      "Unlimited active products & low-stock alerts",
      "Unlimited daily sales & customer khata",
      "Universal Voice Assistant across every screen",
      "Server-assisted speech proxy (when configured)",
      "Priority email support & full audit history",
    ],
  },
};

export const PLAN_LIST: PlanDefinition[] = [PLAN_CATALOGUE.starter, PLAN_CATALOGUE.plus];

export function getPlanByKey(key: string | null | undefined): PlanDefinition | null {
  if (key === "starter" || key === "plus") {
    return PLAN_CATALOGUE[key];
  }
  return null;
}

export function formatPlanPrice(plan: PlanDefinition): string {
  return `${formatINR(plan.pricePaise)}/${plan.interval === "monthly" ? "month" : "year"}`;
}
