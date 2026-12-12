import { auth } from "../../../../../auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { addressSchema } from "@/lib/commerce";
import { prisma } from "@/lib/prisma";

async function activeUserId() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, status: true } });
  return user?.status === "ACTIVE" ? user.id : null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await activeUserId();
  if (!userId) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  if (!z.string().regex(/^[a-f\d]{24}$/i).safeParse(id).success) return NextResponse.json({ message: "Address not found." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Check the address fields." }, { status: 400 });
  const owned = await prisma.address.findFirst({ where: { id, userId }, select: { id: true } });
  if (!owned) return NextResponse.json({ message: "Address not found." }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    await tx.address.update({ where: { id }, data: { ...parsed.data, line2: parsed.data.line2 || null, postalCode: parsed.data.postalCode || null } });
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await activeUserId();
  if (!userId) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const deleted = await prisma.$transaction(async (tx) => {
    const address = await tx.address.findFirst({ where: { id, userId } });
    if (!address) return false;
    await tx.address.delete({ where: { id } });
    if (address.isDefault) {
      const replacement = await tx.address.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
      if (replacement) await tx.address.update({ where: { id: replacement.id }, data: { isDefault: true } });
    }
    return true;
  });
  if (!deleted) return NextResponse.json({ message: "Address not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
