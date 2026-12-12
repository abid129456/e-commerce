import { auth } from "../../../../../auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ productIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(100) });
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Please sign in before merging your wishlist." }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  if (user?.status !== "ACTIVE") return NextResponse.json({ message: "Your account cannot update a wishlist." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid guest wishlist." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Guest wishlist has invalid products." }, { status: 400 });
  const products = await prisma.product.findMany({ where: { id: { in: [...new Set(parsed.data.productIds)] }, isActive: true }, select: { id: true } });
  await prisma.$transaction(async (tx) => {
    const wishlist = await tx.wishlist.upsert({ where: { userId }, create: { userId }, update: {} });
    for (const product of products) await tx.wishlistItem.upsert({ where: { wishlistId_productId: { wishlistId: wishlist.id, productId: product.id } }, create: { wishlistId: wishlist.id, productId: product.id }, update: {} });
  });
  return NextResponse.json({ ok: true, merged: products.length });
}
