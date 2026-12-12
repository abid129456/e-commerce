import { hash } from "bcryptjs";
import { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();
const seedConfig = z.object({
  DATABASE_URL: z.string().min(1),
  ADMIN_NAME: z.string().trim().min(2).max(80),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(12).max(128),
});

async function seedAdmin() {
  const parsed = seedConfig.safeParse(process.env);
  if (!parsed.success) throw new Error("Set DATABASE_URL, ADMIN_NAME, ADMIN_EMAIL, and a 12+ character ADMIN_PASSWORD before seeding.");
  if (/[<>]/.test(parsed.data.DATABASE_URL) || !/^mongodb(?:\+srv)?:\/\//.test(parsed.data.DATABASE_URL)) {
    throw new Error("DATABASE_URL must be a real mongodb:// or mongodb+srv:// connection string.");
  }
  const email = parsed.data.ADMIN_EMAIL.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (existing) {
    if (existing.role !== "ADMIN") throw new Error("An account already uses ADMIN_EMAIL but is not an admin; review it manually.");
    console.info("Admin seed skipped because this admin account already exists.");
    return;
  }

  const password = await hash(parsed.data.ADMIN_PASSWORD, 12);
  try {
    await prisma.user.create({
      data: { name: parsed.data.ADMIN_NAME.trim(), email, password, role: "ADMIN", status: "ACTIVE" },
      select: { id: true },
    });
    console.info("Admin account created.");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      console.info("Admin seed skipped because this admin account already exists.");
      return;
    }
    throw error;
  }
}

seedAdmin()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Admin seed failed.");
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
