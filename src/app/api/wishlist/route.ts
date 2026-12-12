import { auth } from "../../../../auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const changeSchema = z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), action: z.enum(["add", "remove"]) });
const previewSchema = z.object({ productIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(100) });
async function currentCustomer() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, status: true } });
  return user?.status === "ACTIVE" ? user : null;
}
export async function GET() {
  const user = await currentCustomer();
  if (!user) return NextResponse.json({ message: "Sign in to view your wishlist." }, { status: 401 });
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId: user.id },
    include: { items: { include: { product: { select: {
      id: true, slug: true, name: true, price: true, comparePrice: true, stock: true, images: true, isActive: true,
      variants: { select: { id: true, label: true, value: true, priceAdjustment: true, stock: true, isActive: true } },
    } } } } },
  });
  return NextResponse.json({ items: wishlist?.items ?? [] });
}
export async function PUT(request: Request) {
  const user = await currentCustomer();
  if (!user) return NextResponse.json({ message: "Sign in to update your wishlist." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  const parsed = changeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid product." }, { status: 400 });
  if (parsed.data.action === "remove") {
    const wishlist = await prisma.wishlist.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (wishlist) await prisma.wishlistItem.deleteMany({ where: { wishlistId: wishlist.id, productId: parsed.data.productId } });
    return NextResponse.json({ ok: true });
  }
  const product = await prisma.product.findFirst({ where: { id: parsed.data.productId, isActive: true }, select: { id: true } });
  if (!product) return NextResponse.json({ message: "This product is unavailable." }, { status: 404 });
  const wishlist = await prisma.wishlist.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
  await prisma.wishlistItem.upsert({ where: { wishlistId_productId: { wishlistId: wishlist.id, productId: product.id } }, create: { wishlistId: wishlist.id, productId: product.id }, update: {} });
  return NextResponse.json({ ok: true });
}
export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid wishlist." }, { status: 400 }); }
  const parsed = previewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Guest wishlist has invalid products." }, { status: 400 });
  const products = await prisma.product.findMany({ where: { id: { in: [...new Set(parsed.data.productIds)] }, isActive: true }, select: {
    id: true, slug: true, name: true, price: true, comparePrice: true, stock: true, images: true,
    variants: { select: { id: true, label: true, value: true, priceAdjustment: true, stock: true, isActive: true } },
  } });
  return NextResponse.json({ items: products });
}
