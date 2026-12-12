import { PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendOrderEmail } from "@/lib/email";
import { releaseOrderInventory } from "@/lib/orders";
import { querySslTransaction, validateSslSuccess } from "@/lib/sslcommerz";
import { paymentDataMatches, paymentRiskCleared } from "@/lib/commerce";

function sameAmount(value: string | number | undefined, amount: number) {
  if (value === undefined || !Number.isFinite(Number(value))) return false;
  return Math.abs(Number(value) - amount) < 0.005;
}

export async function processSslCallback(form: FormData, allowFailure: boolean) {
  const tranId = String(form.get("tran_id") ?? "");
  if (!/^[a-f\d]{24}$/i.test(tranId)) throw new Error("Invalid transaction reference.");
  const payment = await prisma.payment.findUnique({ where: { id: tranId }, include: { order: true } });
  if (!payment || payment.method !== "SSLCOMMERZ") throw new Error("Unknown payment reference.");
  if (payment.status === PaymentStatus.PAID) return { orderId: payment.orderId, paid: true, duplicate: true };

  const valId = String(form.get("val_id") ?? "");
  if (valId) {
    const validation = await validateSslSuccess(valId);
    const expectedStoreId = process.env.SSLCOMMERZ_STORE_ID;
    if (!paymentDataMatches({ status: validation.status, transactionId: validation.tran_id, expectedTransactionId: tranId, currency: validation.currency, currencyType: validation.currency_type, currencyAmount: validation.currency_amount, expectedAmount: payment.amount }) || validation.val_id !== valId || (validation.store_id && validation.store_id !== expectedStoreId)) throw new Error("SSLCommerz payment validation did not match this order.");
    if (!paymentRiskCleared(validation.risk_level)) return { orderId: payment.orderId, paid: false, riskHold: true, duplicate: false };
    let shouldEmail = false;
    await prisma.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { id: payment.id }, include: { order: true } });
      if (!current) throw new Error("Payment not found.");
      if (current.status === PaymentStatus.PAID) return;
      if (current.order.total !== payment.order.total) throw new Error("Order total changed unexpectedly.");
      const updated = await tx.payment.updateMany({ where: { id: current.id, status: PaymentStatus.PENDING }, data: { status: PaymentStatus.PAID, transactionId: tranId, validationId: validation.val_id ?? valId, verifiedAt: new Date() } });
      if (!updated.count) throw new Error("Payment state changed. Retry the notification.");
      const orderUpdate = await tx.order.updateMany({ where: { id: current.orderId, status: "PENDING" }, data: { status: "CONFIRMED", paymentStatus: PaymentStatus.PAID } });
      if (!orderUpdate.count) throw new Error("Order state changed while confirming payment.");
      await tx.orderStatusEvent.create({ data: { orderId: current.orderId, status: "CONFIRMED", note: "Payment verified by SSLCommerz." } });
      shouldEmail = true;
    }, { maxWait: 10000, timeout: 15000 });
    if (shouldEmail) await sendOrderEmail(payment.order.customerEmail, `Payment confirmed for ${payment.order.orderNumber}`, `Your payment of BDT ${payment.amount.toFixed(2)} for order ${payment.order.orderNumber} is confirmed.`);
    return { orderId: payment.orderId, paid: true, duplicate: !shouldEmail };
  }

  if (!allowFailure) throw new Error("SSLCommerz has not supplied a validation ID.");
  const providerTransactions = await querySslTransaction(tranId);
  const verified = providerTransactions.find((entry) => entry.tran_id === tranId && ["FAILED", "CANCELLED", "EXPIRED"].includes(entry.status ?? ""));
  if (!verified || !sameAmount(verified.currency_amount, payment.amount) || verified.currency_type !== "BDT" || verified.currency !== "BDT") throw new Error("SSLCommerz failure status could not be verified.");
  await prisma.payment.updateMany({ where: { id: payment.id, status: PaymentStatus.PENDING }, data: { status: verified.status === "FAILED" ? PaymentStatus.FAILED : PaymentStatus.CANCELLED, transactionId: tranId } });
  await releaseOrderInventory(payment.orderId);
  if (verified.status === "FAILED") await sendOrderEmail(payment.order.customerEmail, `Payment failed for ${payment.order.orderNumber}`, `We could not confirm payment for order ${payment.order.orderNumber}. The order has been cancelled. You can place it again from your cart.`);
  return { orderId: payment.orderId, paid: false, duplicate: false };
}

export function isCallbackConflict(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code);
}
