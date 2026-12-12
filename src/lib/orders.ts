import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { calculateCouponDiscount, deliveryForDistrict, roundMoney } from "@/lib/commerce";

export class CheckoutError extends Error {}

export async function createOrderFromCart(userId: string, input: {
  addressId: string; paymentMethod: "COD" | "SSLCOMMERZ"; couponCode?: string;
  billingName: string; billingEmail: string; billingPhone: string;
}) {
  return prisma.$transaction(async (tx) => {
    const address = await tx.address.findFirst({ where: { id: input.addressId, userId } });
    if (!address) throw new CheckoutError("Choose an address saved to your account.");
    const cart = await tx.cart.findUnique({ where: { userId }, include: { items: true } });
    if (!cart?.items.length) throw new CheckoutError("Your cart is empty.");
    const productIds = cart.items.map((item) => item.productId);
    const products = await tx.product.findMany({ where: { id: { in: productIds }, isActive: true }, include: { variants: true } });
    if (products.length !== cart.items.length) throw new CheckoutError("A cart item is unavailable. Refresh your cart.");
    const byId = new Map(products.map((product) => [product.id, product]));
    let subtotal = 0;
    for (const item of cart.items) {
      const product = byId.get(item.productId);
      if (!product || !Number.isFinite(product.price) || product.price <= 0 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) throw new CheckoutError("A cart item is unavailable or has an invalid quantity.");
      const variant = item.variantId ? product.variants.find((option) => option.id === item.variantId && option.isActive) : null;
      if (product.variants.length && !variant) throw new CheckoutError(`Choose a valid option for ${product.name}.`);
      if (item.variantId && !variant) throw new CheckoutError(`The selected option for ${product.name} is unavailable.`);
      const unitPrice = product.price + (variant?.priceAdjustment ?? 0);
      if (unitPrice <= 0 || (variant?.stock ?? product.stock) < item.quantity) throw new CheckoutError(`Not enough stock for ${product.name}.`);
      subtotal += unitPrice * item.quantity;
    }
    subtotal = roundMoney(subtotal);
    if (!Number.isFinite(subtotal) || subtotal <= 0) throw new CheckoutError("The cart total is invalid.");
    const delivery = deliveryForDistrict(address.district);
    let coupon: { id: string; code: string; type: "FIXED" | "PERCENTAGE"; value: number; maxDiscount: number | null; minPurchase: number; usageLimit: number | null; perUserLimit: number; usageCount: number; isActive: boolean; expiresAt: Date | null } | null = null;
    let discount = 0;
    const normalizedCode = input.couponCode?.trim().toUpperCase();
    if (normalizedCode) {
      coupon = await tx.coupon.findUnique({ where: { code: normalizedCode } });
      if (!coupon || !coupon.isActive || (coupon.expiresAt && coupon.expiresAt <= new Date()) || subtotal < coupon.minPurchase || (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit)) throw new CheckoutError("This coupon is invalid or no longer available.");
      const redemptionCount = await tx.couponRedemption.count({ where: { couponId: coupon.id, userId } });
      if (redemptionCount >= coupon.perUserLimit) throw new CheckoutError("This coupon has reached its per-customer limit.");
      discount = calculateCouponDiscount(coupon, subtotal);
    }
    for (const item of cart.items) {
      const product = byId.get(item.productId)!;
      const variant = item.variantId ? product.variants.find((option) => option.id === item.variantId && option.isActive) : null;
      const reserved = variant
        ? await tx.productVariant.updateMany({ where: { id: variant.id, productId: product.id, isActive: true, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } })
        : await tx.product.updateMany({ where: { id: item.productId, isActive: true, stock: { gte: item.quantity }, variants: { none: {} } }, data: { stock: { decrement: item.quantity } } });
      if (reserved.count !== 1) throw new CheckoutError(`Not enough stock for ${byId.get(item.productId)?.name ?? "an item"}.`);
    }
    if (coupon) {
      const updated = await tx.coupon.updateMany({ where: { id: coupon.id, isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }], ...(coupon.usageLimit === null ? {} : { usageCount: { lt: coupon.usageLimit } }) }, data: { usageCount: { increment: 1 } } });
      if (updated.count !== 1) throw new CheckoutError("This coupon has just reached its usage limit.");
    }
    const total = roundMoney(Math.max(0, subtotal - discount + delivery.charge));
    const orderNumber = `SS-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const order = await tx.order.create({
      data: {
        orderNumber, userId, couponId: coupon?.id, status: input.paymentMethod === "COD" ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
        paymentMethod: input.paymentMethod, paymentStatus: input.paymentMethod === "COD" ? PaymentStatus.PENDING : PaymentStatus.PENDING,
        customerName: input.billingName, customerEmail: input.billingEmail, customerPhone: input.billingPhone,
        shippingLine1: address.line1, shippingLine2: address.line2, shippingCity: address.city, shippingDistrict: address.district,
        shippingPostalCode: address.postalCode, deliveryMethod: delivery.method, estimatedDelivery: delivery.estimate,
        subtotal, discount, shippingCharge: delivery.charge, total, currency: "BDT",
        items: { create: cart.items.map((item) => {
          const product = byId.get(item.productId)!;
          const variant = item.variantId ? product.variants.find((option) => option.id === item.variantId && option.isActive) : null;
          const unitPrice = product.price + (variant?.priceAdjustment ?? 0);
          return { productId: product.id, variantId: variant?.id ?? null, productName: product.name, productSku: product.sku, productImage: product.images[0] ?? null, variantLabel: variant?.label ?? null, variantValue: variant?.value ?? null, variantSku: variant?.sku ?? null, quantity: item.quantity, unitPrice, lineTotal: roundMoney(unitPrice * item.quantity) };
        }) },
        statusHistory: { create: { status: input.paymentMethod === "COD" ? OrderStatus.CONFIRMED : OrderStatus.PENDING, note: "Order placed by customer." } },
        payment: { create: { method: input.paymentMethod, amount: total, currency: "BDT", status: PaymentStatus.PENDING } },
      },
      include: { items: true, payment: true },
    });
    if (coupon) await tx.couponRedemption.create({ data: { couponId: coupon.id, userId, orderId: order.id } });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  }, { maxWait: 10000, timeout: 20000 });
}

export async function releaseOrderInventory(orderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, couponRedemption: true } });
    if (!order || order.status === "CANCELLED" || order.paymentStatus === "PAID") return false;
    for (const item of order.items) await (item.variantId ? tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } }) : tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } })).catch((error: unknown) => {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")) throw error;
    });
    const cart = await tx.cart.upsert({ where: { userId: order.userId }, create: { userId: order.userId }, update: {} });
    for (const item of order.items) {
      const variantKey = item.variantId ?? "default";
      await tx.cartItem.upsert({ where: { cartId_productId_variantKey: { cartId: cart.id, productId: item.productId, variantKey } }, create: { cartId: cart.id, productId: item.productId, variantId: item.variantId, variantKey, quantity: item.quantity }, update: { quantity: { increment: item.quantity } } });
    }
    if (order.couponRedemption) {
      await tx.couponRedemption.delete({ where: { id: order.couponRedemption.id } });
      await tx.coupon.update({ where: { id: order.couponId! }, data: { usageCount: { decrement: 1 } } });
    }
    await tx.order.update({ where: { id: order.id }, data: { status: OrderStatus.CANCELLED } });
    await tx.orderStatusEvent.create({ data: { orderId: order.id, status: OrderStatus.CANCELLED, note: "Order cancelled and reserved stock released." } });
    return true;
  });
}

export function isValidOrderTransition(from: OrderStatus, to: OrderStatus) {
  const allowed: Record<OrderStatus, OrderStatus[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PROCESSING", "CANCELLED"], PROCESSING: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"], DELIVERED: [], CANCELLED: [],
  };
  return allowed[from].includes(to);
}
