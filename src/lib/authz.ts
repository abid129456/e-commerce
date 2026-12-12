import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { auth } from "../../auth";
import { prisma } from "@/lib/prisma";
import { hasRoleAccess } from "@/lib/commerce";

export async function requireUser(returnTo?: string) {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect(returnTo ? `/login?callbackUrl=${encodeURIComponent(returnTo)}` : "/login");

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") redirect(returnTo ? `/login?error=account&callbackUrl=${encodeURIComponent(returnTo)}` : "/login?error=account");
  return user;
}

export async function requireRoles(...roles: UserRole[]) {
  const user = await requireUser();
  if (!hasRoleAccess(user.role, roles)) redirect("/unauthorized");
  return user;
}

export async function requireRolesForAction(...roles: UserRole[]) {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new Error("You must be signed in to continue.");

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") throw new Error("Your account cannot perform this action.");
  if (!hasRoleAccess(user.role, roles)) throw new Error("You are not authorized to perform this action.");
  return user;
}
