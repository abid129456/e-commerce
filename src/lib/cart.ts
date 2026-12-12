import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasAvailableStock, selectSellableVariant } from "@/lib/commerce";

export const cartItemSchema = z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), variantId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(), quantity: z.number().int().min(1).max(50) });
export const cartPreviewSchema = z.object({ items: z.array(cartItemSchema).max(100), strict: z.boolean().default(true) });

export async function resolveCartLine(input: z.infer<typeof cartItemSchema>) {
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 50) return { error: "Choose a quantity from 1 to 50." as const };
  const product = await prisma.product.findFirst({ where: { id: input.productId, isActive: true }, include: { variants: true } });
  if (!product) return { error: "This product is unavailable." as const };
  const selection = selectSellableVariant(product.variants, input.variantId);
  if (selection.error) return { error: selection.error };
  const variant = selection.variant;
  const stock = variant?.stock ?? product.stock;
  const price = product.price + (variant?.priceAdjustment ?? 0);
  if (!Number.isFinite(price) || price <= 0) return { error: "This product option has an invalid price." as const };
  if (!hasAvailableStock(stock, input.quantity)) return { error: "The requested quantity is not in stock." as const };
  return { product, variant, stock, price };
}
