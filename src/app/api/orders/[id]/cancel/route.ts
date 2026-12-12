import { auth } from "../../../../../../auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const { id } = await params;
  if (!z.string().regex(/^[a-f\d]{24}$/i).safeParse(id).success) return NextResponse.json({ message: "Order not found." }, { status: 404 });
  const result = await prisma.order.updateMany({ where: { id, userId, status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] }, cancellationRequestedAt: null }, data: { cancellationRequestedAt: new Date() } });
  if (!result.count) return NextResponse.json({ message: "This order is no longer eligible for a cancellation request." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
