import { hash } from "bcryptjs";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(10).max(128),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Please check the information and try again." }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Enter a name, valid email, and password of at least 10 characters." }, { status: 400 });
  }

  const password = await hash(parsed.data.password, 12);
  try {
    await prisma.user.create({
      data: { name: parsed.data.name, email: parsed.data.email, password, role: "CUSTOMER", status: "ACTIVE" },
      select: { id: true },
    });
    return NextResponse.json({ message: "Your account is ready. You can sign in now." }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ message: "An account with that email already exists." }, { status: 409 });
    }
    console.error("Customer registration failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ message: "We could not create your account right now. Please try again." }, { status: 500 });
  }
}
