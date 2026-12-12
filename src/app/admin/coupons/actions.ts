"use server";

import { CouponType, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRolesForAction } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

const idSchema = z.string().regex(/^[a-f\d]{24}$/i);
const schema = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Z0-9_-]+$/), type: z.nativeEnum(CouponType),
  value: z.number().positive().max(1000000), minPurchase: z.number().nonnegative(), maxDiscount: z.number().positive().nullable(),
  usageLimit: z.number().int().positive().nullable(), perUserLimit: z.number().int().positive().max(1000), expiresAt: z.date().nullable(), isActive: z.boolean(),
}).refine((value) => value.type !== CouponType.PERCENTAGE || value.value <= 100, { message: "Percentage cannot exceed 100.", path: ["value"] });

function read(formData: FormData) {
  const date = String(formData.get("expiresAt") ?? "");
  const maxDiscount = String(formData.get("maxDiscount") ?? "").trim();
  const usageLimit = String(formData.get("usageLimit") ?? "").trim();
  return schema.safeParse({ code: String(formData.get("code") ?? "").trim().toUpperCase(), type: formData.get("type"), value: Number(formData.get("value")), minPurchase: Number(formData.get("minPurchase") || 0), maxDiscount: maxDiscount ? Number(maxDiscount) : null, usageLimit: usageLimit ? Number(usageLimit) : null, perUserLimit: Number(formData.get("perUserLimit") || 1), expiresAt: date ? new Date(date) : null, isActive: formData.get("isActive") === "on" });
}

function errorKey(error: unknown) { return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" ? "duplicate" : "save"; }

export async function saveCouponAction(formData: FormData) {
  await requireRolesForAction("ADMIN");
  const idValue = String(formData.get("id") ?? "");
  const id = idValue ? idSchema.safeParse(idValue) : null;
  if (id && !id.success) redirect("/admin/coupons?error=invalid");
  const parsed = read(formData);
  if (!parsed.success) redirect(`${id?.success ? `/admin/coupons?edit=${id.data}` : "/admin/coupons?new=1"}&error=invalid`);
  try {
    if (id?.success) await prisma.coupon.update({ where: { id: id.data }, data: parsed.data });
    else await prisma.coupon.create({ data: parsed.data });
  } catch (error) { redirect(`/admin/coupons?${id?.success ? `edit=${id.data}&` : "new=1&"}error=${errorKey(error)}`); }
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=1");
}

export async function deleteCouponAction(formData: FormData) {
  await requireRolesForAction("ADMIN");
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/coupons?error=invalid");
  try { await prisma.coupon.delete({ where: { id: id.data } }); } catch { redirect("/admin/coupons?error=in-use"); }
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=1");
}
