"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRolesForAction } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(5000),
  price: z.number().finite().positive(),
  comparePrice: z.number().finite().positive().nullable(),
  images: z.array(z.url()).min(1).max(8),
  stock: z.number().int().nonnegative().max(1000000),
  sku: z.string().trim().min(2).max(80),
  categoryId: objectId,
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  variants: z.array(z.object({ label: z.string().trim().min(1).max(40), value: z.string().trim().min(1).max(80), priceAdjustment: z.number().finite().min(-1000000).max(1000000), stock: z.number().int().nonnegative().max(1000000), sku: z.string().trim().min(2).max(80) })).max(50),
}).refine((data) => new Set(data.variants.map((variant) => `${variant.label.toLowerCase()}|${variant.value.toLowerCase()}`)).size === data.variants.length, { path: ["variants"] });

function getProductData(formData: FormData) {
  const comparePrice = String(formData.get("comparePrice") ?? "").trim();
  const variants = String(formData.get("variants") ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [label, value, priceAdjustment, stock, sku] = line.split("|").map((part) => part.trim());
    return { label, value, priceAdjustment: Number(priceAdjustment), stock: Number(stock), sku };
  });
  return productSchema.safeParse({
    name: formData.get("name"), slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    description: formData.get("description"), price: Number(formData.get("price")),
    comparePrice: comparePrice ? Number(comparePrice) : null,
    images: String(formData.get("images") ?? "").split(/\r?\n/).map((image) => image.trim()).filter(Boolean),
    stock: Number(formData.get("stock")), sku: formData.get("sku"), categoryId: formData.get("categoryId"),
    isActive: formData.get("isActive") === "on", isFeatured: formData.get("isFeatured") === "on", variants,
  });
}

function messageForProductError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" ? "duplicate" : "save";
}

export async function createProductAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const parsed = getProductData(formData);
  if (!parsed.success) redirect("/admin/products?new=1&error=invalid");
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
  if (!category) redirect("/admin/products?new=1&error=category");
  try {
    const { variants, ...productData } = parsed.data;
    await prisma.product.create({ data: { ...productData, variants: { create: variants } } });
  } catch (error) {
    redirect(`/admin/products?new=1&error=${messageForProductError(error)}`);
  }
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/admin/dashboard");
  redirect("/admin/products?saved=1");
}

export async function updateProductAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/products?error=invalid");
  const parsed = getProductData(formData);
  if (!parsed.success) redirect(`/admin/products?edit=${id.data}&error=invalid`);
  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
  if (!category) redirect(`/admin/products?edit=${id.data}&error=category`);
  try {
    const { variants, ...productData } = parsed.data;
    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id: id.data }, data: productData });
      const existing = await tx.productVariant.findMany({ where: { productId: id.data }, select: { id: true, sku: true, label: true, value: true } });
      for (const variant of variants) {
        const skuOwner = await tx.productVariant.findFirst({ where: { sku: variant.sku, productId: { not: id.data } }, select: { id: true } });
        if (skuOwner) throw new Error("Variant SKU is already in use.");
        const match = existing.find((candidate) => candidate.label.toLowerCase() === variant.label.toLowerCase() && candidate.value.toLowerCase() === variant.value.toLowerCase());
        if (match) await tx.productVariant.update({ where: { id: match.id }, data: { ...variant, isActive: true } });
        else await tx.productVariant.create({ data: { ...variant, productId: id.data } });
      }
      const retained = variants.map((variant) => ({ label: variant.label.toLowerCase(), value: variant.value.toLowerCase() }));
      const removedIds = existing.filter((candidate) => !retained.some((variant) => variant.label === candidate.label.toLowerCase() && variant.value === candidate.value.toLowerCase())).map((candidate) => candidate.id);
      if (removedIds.length) {
        await tx.productVariant.updateMany({ where: { id: { in: removedIds }, cartItems: { some: {} } }, data: { isActive: false } });
        await tx.productVariant.deleteMany({ where: { id: { in: removedIds }, cartItems: { none: {} } } });
      }
    });
  } catch (error) {
    redirect(`/admin/products?edit=${id.data}&error=${messageForProductError(error)}`);
  }
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/admin/dashboard");
  redirect("/admin/products?saved=1");
}

export async function deleteProductAction(formData: FormData) {
  await requireRolesForAction("ADMIN", "MANAGER");
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/products?error=invalid");
  try {
    await prisma.product.delete({ where: { id: id.data } });
  } catch {
    redirect("/admin/products?error=delete");
  }
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/admin/dashboard");
  redirect("/admin/products?saved=1");
}
