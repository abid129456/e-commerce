import { auth } from "../../../../../auth";
import { NextResponse } from "next/server";
import { cartPreviewSchema, resolveCartLine } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Please sign in before merging your cart." }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  if (user?.status !== "ACTIVE") return NextResponse.json({ message: "Your account cannot update a cart." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid guest cart." }, { status: 400 }); }
  const parsed = cartPreviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Guest cart has invalid items." }, { status: 400 });
  const merged = new Map<string, (typeof parsed.data.items)[number]>();
  for (const item of parsed.data.items) {
    const key = `${item.productId}:${item.variantId ?? "default"}`;
    const previous = merged.get(key);
    merged.set(key, { ...item, quantity: item.quantity + (previous?.quantity ?? 0) });
  }
  type ResolvedLine = Extract<Awaited<ReturnType<typeof resolveCartLine>>, { product: unknown }>;
  const checked: { item: (typeof merged extends Map<string, infer T> ? T : never); resolved: ResolvedLine }[] = [];
  let skipped = 0;
  let clamped = 0;
  for (const item of merged.values()) {
    const resolved = await resolveCartLine({ ...item, quantity: 1 });
    if ("error" in resolved) { skipped += 1; continue; }
    const quantity = Math.min(item.quantity, resolved.stock);
    if (quantity < item.quantity) clamped += 1;
    checked.push({ item: { ...item, quantity }, resolved });
  }
  await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    for (const { item, resolved } of checked) {
      const variantKey = resolved.variant?.id ?? "default";
      const where = { cartId_productId_variantKey: { cartId: cart.id, productId: resolved.product.id, variantKey } };
      const existing = await tx.cartItem.findUnique({ where, select: { quantity: true } });
      const requested = (existing?.quantity ?? 0) + item.quantity;
      const quantity = Math.min(resolved.stock, requested);
      if (quantity < requested) clamped += 1;
      if (quantity === 0) { skipped += 1; continue; }
      await tx.cartItem.upsert({ where, create: { cartId: cart.id, productId: resolved.product.id, variantId: resolved.variant?.id ?? null, variantKey, quantity }, update: { quantity } });
    }
  });
  return NextResponse.json({ ok: true, merged: checked.length, skipped, clamped });
}
