import { z } from "zod";

const money = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

export const shippingRates = {
  dhaka: money(process.env.SHIPPING_DHAKA_BDT, 70),
  outsideDhaka: money(process.env.SHIPPING_OUTSIDE_DHAKA_BDT, 130),
};

export function formatTaka(amount: number) {
  return `৳${new Intl.NumberFormat("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
}

export function normalizeDeliveryEstimate(estimate: string) {
  return estimate.replaceAll("\u00e2\u20ac\u201c", "–");
}

export function deliveryForDistrict(district: string) {
  const isDhaka = district.trim().toLowerCase() === "dhaka";
  return {
    charge: isDhaka ? shippingRates.dhaka : shippingRates.outsideDhaka,
    method: isDhaka ? "Inside Dhaka" : "Outside Dhaka",
    estimate: isDhaka ? "1–2 business days" : "3–5 business days",
  };
}

export const addressSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/),
  line1: z.string().trim().min(4).max(200),
  line2: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(20).optional().default(""),
  isDefault: z.boolean().default(false),
});

export const checkoutSchema = z.object({
  addressId: z.string().regex(/^[a-f\d]{24}$/i),
  paymentMethod: z.enum(["COD", "SSLCOMMERZ"]),
  couponCode: z.string().trim().max(40).optional().default(""),
  billingName: z.string().trim().min(2).max(100),
  billingEmail: z.email().trim().toLowerCase(),
  billingPhone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/),
});

export const couponCodeSchema = z.string().trim().min(2).max(40).transform((code) => code.toUpperCase());

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function hasAvailableStock(stock: number, quantity: number) {
  return Number.isInteger(stock) && stock >= 0 && Number.isInteger(quantity) && quantity > 0 && quantity <= stock;
}

export function hasRoleAccess(role: string, allowedRoles: readonly string[]) {
  return allowedRoles.includes(role);
}

export function selectSellableVariant<T extends { id: string; isActive: boolean }>(variants: readonly T[], selectedId: string | null | undefined) {
  if (!variants.length) return selectedId ? { variant: null, error: "This product has no selectable options." } : { variant: null, error: null };
  if (!selectedId) return { variant: null, error: "Choose an available product option." };
  const variant = variants.find((option) => option.id === selectedId && option.isActive) ?? null;
  return variant ? { variant, error: null } : { variant: null, error: "That product option is unavailable." };
}

export function paymentDataMatches(input: {
  status: string; transactionId: string; expectedTransactionId: string; currency: string;
  currencyType: string; currencyAmount: string | number; expectedAmount: number;
}) {
  return ["VALID", "VALIDATED"].includes(input.status)
    && input.transactionId === input.expectedTransactionId
    && input.currency === "BDT"
    && input.currencyType === "BDT"
    && Number.isFinite(Number(input.currencyAmount))
    && Math.abs(Number(input.currencyAmount) - input.expectedAmount) < 0.005;
}

export function paymentRiskCleared(riskLevel: string | number) { return Number(riskLevel) === 0; }

export function calculateCouponDiscount(coupon: { type: "PERCENTAGE" | "FIXED"; value: number; maxDiscount: number | null }, subtotal: number) {
  let discount = coupon.type === "PERCENTAGE" ? subtotal * coupon.value / 100 : coupon.value;
  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  return roundMoney(Math.min(Math.max(discount, 0), subtotal));
}
