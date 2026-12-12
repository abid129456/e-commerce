import { auth } from "../../../../auth";
import { NextResponse } from "next/server";
import { addressSchema } from "@/lib/commerce";
import { prisma } from "@/lib/prisma";

async function activeUserId() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, status: true } });
  return user?.status === "ACTIVE" ? user.id : null;
}

export async function GET() {
  const userId = await activeUserId();
  if (!userId) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const addresses = await prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return NextResponse.json({ addresses });
}

export async function POST(request: Request) {
  const userId = await activeUserId();
  if (!userId) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Check the address fields." }, { status: 400 });
  const address = await prisma.$transaction(async (tx) => {
    const existing = await tx.address.count({ where: { userId } });
    if (!existing || parsed.data.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({ data: { ...parsed.data, line2: parsed.data.line2 || null, postalCode: parsed.data.postalCode || null, userId, isDefault: !existing || parsed.data.isDefault } });
  });
  return NextResponse.json({ address }, { status: 201 });
}
