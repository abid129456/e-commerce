import { NextResponse } from "next/server";
import { cartPreviewSchema, resolveCartLine } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid guest cart." }, { status: 400 }); }
  const parsed = cartPreviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Guest cart has invalid items." }, { status: 400 });
  const merged = new Map<string, (typeof parsed.data.items)[number]>();
  for (const item of parsed.data.items) {
    const key = `${item.productId}:${item.variantId ?? "default"}`;
    const prior = merged.get(key);
    merged.set(key, { ...item, quantity: item.quantity + (prior?.quantity ?? 0) });
  }
  const items = [];
  for (const item of merged.values()) {
    const resolved = await resolveCartLine(item);
    if ("error" in resolved) {
      const product = await prisma.product.findUnique({ where: { id: item.productId }, include: { variants: true } });
      const variant = product?.variants.find((option) => option.id === item.variantId) ?? null;
      const isQuantityIssue = Boolean(product?.isActive && (!item.variantId || variant?.isActive) && item.quantity > (variant?.stock ?? product.stock));
      if (parsed.data.strict && !isQuantityIssue) return NextResponse.json({ message: resolved.error }, { status: 409 });
      if (parsed.data.strict && isQuantityIssue) return NextResponse.json({ message: resolved.error }, { status: 409 });
      items.push({ productId: item.productId, quantity: item.quantity, variantId: item.variantId, issue: isQuantityIssue ? "stock" : "unavailable", product: { id: item.productId, slug: product?.slug ?? "", name: product?.name ?? "Unavailable product", price: product?.price ?? 0, image: product?.images[0] ?? null, stock: variant?.stock ?? product?.stock ?? 0 }, variant: variant ? { id: variant.id, label: variant.label, value: variant.value, sku: variant.sku, priceAdjustment: variant.priceAdjustment } : null });
      continue;
    }
    items.push({ productId: resolved.product.id, quantity: item.quantity, variantId: resolved.variant?.id ?? null, issue: null, product: { id: resolved.product.id, slug: resolved.product.slug, name: resolved.product.name, price: resolved.product.price, image: resolved.product.images[0] ?? null, stock: resolved.stock }, variant: resolved.variant ? { id: resolved.variant.id, label: resolved.variant.label, value: resolved.variant.value, sku: resolved.variant.sku, priceAdjustment: resolved.variant.priceAdjustment } : null });
  }
  return NextResponse.json({ items });
}
