import { auth } from "../../../../auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { cartItemSchema, resolveCartLine } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

const quantitySchema = z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), variantId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(), quantity: z.number().int().min(0).max(50) });

async function currentCustomer() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, status: true } });
  return user?.status === "ACTIVE" ? user : null;
}

export async function GET() {
  const user = await currentCustomer();
  if (!user) return NextResponse.json({ message: "Sign in to view your cart." }, { status: 401 });
  const cart = await prisma.cart.findUnique({ where: { userId: user.id }, include: { items: { include: { product: { select: { id: true, slug: true, name: true, price: true, stock: true, images: true, isActive: true } }, variant: { select: { id: true, label: true, value: true, sku: true, priceAdjustment: true, stock: true, isActive: true } } } } } });
  return NextResponse.json({ items: cart?.items ?? [] });
}

export async function POST(request: Request) {
  const user = await currentCustomer();
  if (!user) return NextResponse.json({ message: "Sign in to save your cart." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  const parsed = cartItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid product, option, and quantity." }, { status: 400 });
  const resolved = await resolveCartLine(parsed.data);
  if ("error" in resolved) return NextResponse.json({ message: resolved.error }, { status: 409 });
  try {
    await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
      const variantKey = resolved.variant?.id ?? "default";
      const where = { cartId_productId_variantKey: { cartId: cart.id, productId: resolved.product.id, variantKey } };
      const existing = await tx.cartItem.findUnique({ where, select: { quantity: true } });
      const quantity = (existing?.quantity ?? 0) + parsed.data.quantity;
      if (quantity > resolved.stock) throw new Error("CART_STOCK_LIMIT");
      await tx.cartItem.upsert({ where, create: { cartId: cart.id, productId: resolved.product.id, variantId: resolved.variant?.id ?? null, variantKey, quantity }, update: { quantity } });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "CART_STOCK_LIMIT") return NextResponse.json({ message: "That quantity exceeds the available stock." }, { status: 409 });
    console.error("Cart update failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ message: "We could not update your cart." }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function PUT(request: Request) {
  const user = await currentCustomer();
  if (!user) return NextResponse.json({ message: "Sign in to update your cart." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  const parsed = quantitySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid quantity." }, { status: 400 });
  const cart = await prisma.cart.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!cart) return NextResponse.json({ message: "Cart item not found." }, { status: 404 });
  const variantKey = parsed.data.variantId ?? "default";
  if (parsed.data.quantity === 0) {
    const removed = await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId: parsed.data.productId, variantKey } });
    return removed.count ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Cart item not found." }, { status: 404 });
  }
  const resolved = await resolveCartLine({ ...parsed.data, quantity: parsed.data.quantity });
  if ("error" in resolved) return NextResponse.json({ message: resolved.error }, { status: 409 });
  const updated = await prisma.cartItem.updateMany({ where: { cartId: cart.id, productId: parsed.data.productId, variantKey }, data: { quantity: parsed.data.quantity, variantId: resolved.variant?.id ?? null } });
  if (!updated.count) return NextResponse.json({ message: "Cart item not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
