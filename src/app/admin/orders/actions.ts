"use server";

import { OrderStatus, PaymentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRolesForAction } from "@/lib/authz";
import { sendOrderEmail } from "@/lib/email";
import { isValidOrderTransition, releaseOrderInventory } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const statusSchema = z.nativeEnum(OrderStatus);

export async function updateOrderAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const id = objectId.safeParse(formData.get("id"));
  const status = statusSchema.safeParse(formData.get("status"));
  const trackingNumber = z.string().trim().max(100).safeParse(String(formData.get("trackingNumber") ?? ""));
  if (!id.success || !status.success || !trackingNumber.success) redirect("/admin/orders?error=invalid");
  const order = await prisma.order.findUnique({ where: { id: id.data }, select: { id: true, orderNumber: true, userId: true, customerEmail: true, customerName: true, status: true, paymentStatus: true, paymentMethod: true } });
  if (!order || !isValidOrderTransition(order.status, status.data)) redirect(`/admin/orders/${id.data}?error=transition`);
  if (status.data === "CONFIRMED" && order.paymentMethod === "SSLCOMMERZ" && order.paymentStatus !== "PAID") redirect(`/admin/orders/${id.data}?error=unpaid`);
  if (status.data === "SHIPPED" && !trackingNumber.data) redirect(`/admin/orders/${id.data}?error=tracking`);
  if (status.data === "CANCELLED") {
    if (order.paymentStatus === PaymentStatus.PAID) redirect(`/admin/orders/${id.data}?error=refund`);
    const released = await releaseOrderInventory(id.data);
    if (!released) redirect(`/admin/orders/${id.data}?error=refund`);
    await prisma.payment.updateMany({ where: { orderId: id.data, status: { not: PaymentStatus.PAID } }, data: { status: PaymentStatus.CANCELLED } });
  } else {
    const update = await prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({ where: { id: id.data, status: order.status }, data: { status: status.data, trackingNumber: trackingNumber.data || undefined } });
      if (result.count) await tx.orderStatusEvent.create({ data: { orderId: id.data, status: status.data, note: status.data === "SHIPPED" ? `Shipped; tracking ${trackingNumber.data}.` : `Order marked ${status.data.toLowerCase()}.` } });
      return result;
    });
    if (!update.count) redirect(`/admin/orders/${id.data}?error=transition`);
    if (status.data === "SHIPPED") await sendOrderEmail(order.customerEmail, `Order ${order.orderNumber} has shipped`, `Hi ${order.customerName}, your SmartShop order ${order.orderNumber} has shipped. Tracking: ${trackingNumber.data}.`);
    if (status.data === "DELIVERED") await sendOrderEmail(order.customerEmail, `Order ${order.orderNumber} delivered`, `Your SmartShop order ${order.orderNumber} has been marked delivered. We hope you love it.`);
  }
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id.data}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${id.data}`);
  redirect(`/admin/orders/${id.data}?saved=1`);
}

export async function markCashCollectedAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/orders?error=invalid");
  const changed = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: id.data }, select: { id: true, paymentMethod: true, status: true, paymentStatus: true } });
    if (!order || order.paymentMethod !== "COD" || order.paymentStatus === "PAID" || !["SHIPPED", "DELIVERED"].includes(order.status)) return false;
    await tx.payment.update({ where: { orderId: id.data }, data: { status: PaymentStatus.PAID, verifiedAt: new Date() } });
    await tx.order.update({ where: { id: id.data }, data: { paymentStatus: PaymentStatus.PAID } });
    return true;
  });
  if (!changed) redirect(`/admin/orders/${id.data}?error=payment`);
  revalidatePath(`/admin/orders/${id.data}`);
  revalidatePath(`/orders/${id.data}`);
  redirect(`/admin/orders/${id.data}?saved=1`);
}
