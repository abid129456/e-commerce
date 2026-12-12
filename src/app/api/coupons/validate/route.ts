import { auth } from "../../../../../auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateCouponDiscount, couponCodeSchema, roundMoney } from "@/lib/commerce";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Sign in to apply a coupon." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid coupon request." }, { status: 400 }); }
  const requestSchema = z.object({ code: z.unknown() });
  const parsedBody = requestSchema.safeParse(body);
  const parsed = couponCodeSchema.safeParse(parsedBody.success ? parsedBody.data.code : undefined);
  if (!parsed.success) return NextResponse.json({ message: "Enter a valid coupon code." }, { status: 400 });
  const cart = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: { select: { price: true, isActive: true } }, variant: { select: { priceAdjustment: true, stock: true, isActive: true } } } } } });
  const subtotal = roundMoney((cart?.items ?? []).reduce((sum, item) => {
    if (!item.product.isActive || (item.variantId && !item.variant?.isActive)) return sum;
    return sum + (item.product.price + (item.variant?.priceAdjustment ?? 0)) * item.quantity;
  }, 0));
  const coupon = await prisma.coupon.findUnique({ where: { code: parsed.data } });
  const alreadyUsed = coupon ? await prisma.couponRedemption.count({ where: { couponId: coupon.id, userId } }) : 0;
  if (!coupon || !coupon.isActive || (coupon.expiresAt && coupon.expiresAt <= new Date()) || subtotal < coupon.minPurchase || (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) || alreadyUsed >= coupon.perUserLimit) return NextResponse.json({ message: "This coupon is invalid or unavailable for this cart." }, { status: 400 });
  return NextResponse.json({ code: coupon.code, discount: calculateCouponDiscount(coupon, subtotal) });
}
