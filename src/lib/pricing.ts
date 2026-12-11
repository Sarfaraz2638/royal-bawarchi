import type {
  TiffinDuration,
  TiffinOrderConfig,
  TiffinPlanType,
  TiffinSize,
} from "./types";

export const TIFFIN_PRICING: Record<
  TiffinPlanType,
  Record<TiffinSize, Record<TiffinDuration, number>>
> = {
  full_meal: {
    large: { weekly: 110, monthly: 320 },
    medium: { weekly: 85, monthly: 275 },
  },
  curry_only: {
    large: { weekly: 75, monthly: 260 },
    medium: { weekly: 60, monthly: 220 },
  },
};

export const NON_VEG_PRO_PRICING: Record<TiffinDuration, number> = {
  weekly: 15,
  monthly: 40,
};

export const DELIVERY_FEE_PRICING: Record<TiffinDuration, number> = {
  weekly: 15,
  monthly: 40,
};

export const PLAN_LABELS: Record<
  TiffinPlanType,
  { name: string; subtitle: string; includes: string[] }
> = {
  full_meal: {
    name: "Full Meal",
    subtitle: "Curries, Fresh Naan & Fragrant Rice",
    includes: [
      "6 chef-crafted curries/week (3 Tue + 3 Fri)",
      "Fresh tandoori Naan & steamed/zeera Basmati Rice",
      "Ready-to-heat microwave-safe containers",
    ],
  },
  curry_only: {
    name: "Curry Only",
    subtitle: "Just Our Signature Nawabi Curries",
    includes: [
      "6 signature curries/week (3 Tue + 3 Fri)",
      "Perfect if you prepare rice or roti at home",
      "Sealed fresh for 4-day refrigeration",
    ],
  },
};

export const SIZE_LABELS: Record<
  TiffinSize,
  { name: string; container: string; idealFor: string }
> = {
  medium: {
    name: "Medium",
    container: "16 oz containers",
    idealFor: "Ideal for 1–2 hearty meals per curry",
  },
  large: {
    name: "Large",
    container: "24 oz containers",
    idealFor: "Ideal for families or 2–3 generous servings",
  },
};

export interface CalculatedTiffinPrice {
  basePrice: number;
  upgradePrice: number;
  deliveryFee: number;
  totalPrice: number;
  totalCents: number;
  monthlySavings: number;
  summaryTitle: string;
  durationUnit: string;
}

export function calculateTiffinPrice(
  config: TiffinOrderConfig
): CalculatedTiffinPrice {
  const basePrice =
    TIFFIN_PRICING[config.planType][config.size][config.duration];
  const upgradePrice = config.nonVegPro
    ? NON_VEG_PRO_PRICING[config.duration]
    : 0;
  const deliveryFee = DELIVERY_FEE_PRICING[config.duration];
  const totalPrice = basePrice + upgradePrice + deliveryFee;

  // Compare full monthly total (including delivery) against 4 individual weeks
  const fourWeekEquivalent =
    (TIFFIN_PRICING[config.planType][config.size].weekly +
      (config.nonVegPro ? NON_VEG_PRO_PRICING.weekly : 0) +
      DELIVERY_FEE_PRICING.weekly) *
    4;
  const monthlyTotal =
    TIFFIN_PRICING[config.planType][config.size].monthly +
    (config.nonVegPro ? NON_VEG_PRO_PRICING.monthly : 0) +
    DELIVERY_FEE_PRICING.monthly;
  const monthlySavings = Math.max(0, fourWeekEquivalent - monthlyTotal);

  const planName = PLAN_LABELS[config.planType].name;
  const sizeName = SIZE_LABELS[config.size].name;
  const durationLabel = config.duration === "weekly" ? "Weekly" : "Monthly";
  const proSuffix = config.nonVegPro ? " + Non-Veg Pro" : "";

  return {
    basePrice,
    upgradePrice,
    deliveryFee,
    totalPrice,
    totalCents: totalPrice * 100,
    monthlySavings,
    summaryTitle: `${planName} (${sizeName}, ${durationLabel})${proSuffix}`,
    durationUnit: config.duration === "weekly" ? "/week" : "/month",
  };
}
