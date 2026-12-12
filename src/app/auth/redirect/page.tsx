import { redirect } from "next/navigation";
import { requireUser } from "@/lib/authz";

export default async function AuthRedirectPage() {
  const user = await requireUser();
  if (user.role === "ADMIN" || user.role === "MANAGER") redirect("/admin/dashboard");
  redirect("/");
}
