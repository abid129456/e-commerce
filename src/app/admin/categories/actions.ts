"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRolesForAction } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(1000),
  image: z.union([z.url(), z.literal("")]),
  isActive: z.boolean(),
});

function parseCategory(formData: FormData) {
  return categorySchema.safeParse({
    name: formData.get("name"), slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    description: String(formData.get("description") ?? ""), image: String(formData.get("image") ?? "").trim(),
    isActive: formData.get("isActive") === "on",
  });
}

function categoryError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" ? "duplicate" : "save";
}

export async function createCategoryAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const parsed = parseCategory(formData);
  if (!parsed.success) redirect("/admin/categories?new=1&error=invalid");
  try {
    await prisma.category.create({ data: { ...parsed.data, description: parsed.data.description || null, image: parsed.data.image || null } });
  } catch (error) {
    redirect(`/admin/categories?new=1&error=${categoryError(error)}`);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/admin/dashboard");
  redirect("/admin/categories?saved=1");
}

export async function updateCategoryAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/categories?error=invalid");
  const parsed = parseCategory(formData);
  if (!parsed.success) redirect(`/admin/categories?edit=${id.data}&error=invalid`);
  try {
    await prisma.category.update({ where: { id: id.data }, data: { ...parsed.data, description: parsed.data.description || null, image: parsed.data.image || null } });
  } catch (error) {
    redirect(`/admin/categories?edit=${id.data}&error=${categoryError(error)}`);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/admin/dashboard");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/categories?error=invalid");
  const products = await prisma.product.count({ where: { categoryId: id.data } });
  if (products) redirect("/admin/categories?error=in-use");
  try {
    await prisma.category.delete({ where: { id: id.data } });
  } catch {
    redirect("/admin/categories?error=delete");
  }
  revalidatePath("/admin/categories");
  revalidatePath("/admin/dashboard");
  redirect("/admin/categories?saved=1");
}
