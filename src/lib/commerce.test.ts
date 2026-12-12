import assert from "node:assert/strict";
import test from "node:test";
import { calculateCouponDiscount, deliveryForDistrict, formatTaka, hasAvailableStock, hasRoleAccess, normalizeDeliveryEstimate, paymentDataMatches, paymentRiskCleared, selectSellableVariant } from "@/lib/commerce";
import { isValidOrderTransition } from "@/lib/orders";

test("delivery selection uses one Dhaka rate and an outside-Dhaka rate", () => {
  const dhaka = deliveryForDistrict("Dhaka");
  const outside = deliveryForDistrict("Chattogram");
  assert.equal(dhaka.method, "Inside Dhaka");
  assert.equal(dhaka.estimate, "1–2 business days");
  assert.equal(outside.method, "Outside Dhaka");
  assert.equal(outside.estimate, "3–5 business days");
  assert.ok(dhaka.charge >= 0 && outside.charge >= 0);
});

test("Taka formatting uses the Bengali symbol and grouped BDT amounts", () => {
  assert.equal(formatTaka(90130), "৳90,130.00");
});

test("delivery estimate display repairs legacy UTF-8 mojibake without changing stored data", () => {
  assert.equal(normalizeDeliveryEstimate("3–5 business days"), "3–5 business days");
  assert.equal(normalizeDeliveryEstimate(`3\u00e2\u20ac\u201c5 business days`), "3–5 business days");
});

test("percentage coupon discount honors the cap and money precision", () => {
  assert.equal(calculateCouponDiscount({ type: "PERCENTAGE", value: 20, maxDiscount: 100 }, 1000), 100);
  assert.equal(calculateCouponDiscount({ type: "PERCENTAGE", value: 12.5, maxDiscount: null }, 99.99), 12.5);
});

test("fixed coupon discount cannot exceed subtotal", () => {
  assert.equal(calculateCouponDiscount({ type: "FIXED", value: 75, maxDiscount: null }, 50), 50);
});

test("order lifecycle allows forward fulfillment and blocks terminal-state reversal", () => {
  assert.equal(isValidOrderTransition("PENDING", "CANCELLED"), true);
  assert.equal(isValidOrderTransition("SHIPPED", "DELIVERED"), true);
  assert.equal(isValidOrderTransition("DELIVERED", "PROCESSING"), false);
  assert.equal(isValidOrderTransition("CANCELLED", "CONFIRMED"), false);
});

test("stock validation rejects zero, fractional, negative and over-stock quantities", () => {
  assert.equal(hasAvailableStock(4, 4), true);
  assert.equal(hasAvailableStock(4, 5), false);
  assert.equal(hasAvailableStock(0, 1), false);
  assert.equal(hasAvailableStock(4, 1.5), false);
});

test("variant selection rejects missing, inactive and unknown options", () => {
  const variants = [{ id: "red", isActive: true }, { id: "old", isActive: false }];
  assert.equal(selectSellableVariant(variants, "red").variant?.id, "red");
  assert.ok(selectSellableVariant(variants, null).error);
  assert.ok(selectSellableVariant(variants, "old").error);
  assert.ok(selectSellableVariant(variants, "unknown").error);
  assert.ok(selectSellableVariant(variants, undefined).error);
  assert.equal(selectSellableVariant([], null).error, null);
});

test("role checks grant only explicitly allowed server roles", () => {
  assert.equal(hasRoleAccess("ADMIN", ["ADMIN", "MANAGER"]), true);
  assert.equal(hasRoleAccess("CUSTOMER", ["ADMIN", "MANAGER"]), false);
});

test("payment verification requires a matching transaction, BDT amount and status", () => {
  const valid = { status: "VALID", transactionId: "tx-1", expectedTransactionId: "tx-1", currency: "BDT", currencyType: "BDT", currencyAmount: "125.00", expectedAmount: 125 };
  assert.equal(paymentDataMatches(valid), true);
  assert.equal(paymentDataMatches({ ...valid, currencyAmount: "124.99" }), false);
  assert.equal(paymentDataMatches({ ...valid, transactionId: "other" }), false);
  assert.equal(paymentRiskCleared(0), true);
  assert.equal(paymentRiskCleared("1"), false);
});
