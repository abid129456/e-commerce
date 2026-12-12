import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/category-form";
import { DestructiveSubmitButton } from "@/components/admin/submit-button";
import { deleteCategoryAction } from "@/app/admin/categories/actions";
import { requireRoles } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

type Params = { q?: string; status?: string; edit?: string; new?: string; error?: string; saved?: string };

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireRoles("ADMIN", "MANAGER");
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const isActive = params.status === "active" ? true : params.status === "inactive" ? false : undefined;
  const [categories, categoryCounts] = await Promise.all([
    prisma.category.findMany({ where: { ...(isActive === undefined ? {} : { isActive }), ...(query ? { OR: [{ name: { contains: query, mode: "insensitive" as const } }, { slug: { contains: query, mode: "insensitive" as const } }] } : {}) }, orderBy: { name: "asc" } }),
    prisma.product.groupBy({ by: ["categoryId"], _count: { _all: true } }),
  ]);
  let editing = null;
  if (params.edit) {
    if (!/^[a-f\d]{24}$/i.test(params.edit)) notFound();
    editing = await prisma.category.findUnique({ where: { id: params.edit } });
    if (!editing) notFound();
  }
  const errorText: Record<string, string> = { invalid: "Check the name, slug, and image URL fields.", duplicate: "That category slug is already in use.", save: "We could not save this category. Please try again.", delete: "We could not delete this category.", "in-use": "This category still has products. Reassign or remove those products before deleting it." };
  const productCount = new Map(categoryCounts.map((entry) => [entry.categoryId, entry._count._all]));

  return <main className="container container-wide admin-content"><div className="admin-heading"><div><span className="admin-kicker">SMARTSHOP / CATALOG</span><h1>Categories</h1><p>Arrange the shelves for all the good finds.</p></div><Link href="/admin/categories?new=1" className="admin-primary">+ Add category</Link></div>{params.saved && <p className="admin-notice success">Your category changes were saved.</p>}{params.error && <p className="admin-notice error">{errorText[params.error] ?? "The request could not be completed."}</p>}{(params.new || editing) && <section className="admin-panel form-panel"><div className="panel-heading"><div><span className="admin-kicker">CATEGORY DETAILS</span><h2>{editing ? "Edit category" : "Create a category"}</h2></div></div><CategoryForm category={editing ?? undefined} /></section>}<section className="admin-panel"><form className="admin-filters" method="get"><input name="q" defaultValue={query} placeholder="Search categories" aria-label="Search categories" /><select name="status" defaultValue={params.status ?? "all"}><option value="all">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></select><button className="admin-secondary">Filter</button></form><div className="table-wrap"><table className="admin-table"><thead><tr><th>CATEGORY</th><th>SLUG</th><th>PRODUCTS</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{categories.map((category) => <tr key={category.id}><td><strong>{category.name}</strong><small className="table-subtext">{category.description || "No description"}</small></td><td>{category.slug}</td><td>{productCount.get(category.id) ?? 0}</td><td><span className={`status-pill ${category.isActive ? "is-active" : "is-blocked"}`}>{category.isActive ? "active" : "inactive"}</span></td><td><div className="table-actions"><Link href={`/admin/categories?edit=${category.id}`}>Edit</Link><form action={deleteCategoryAction}><input type="hidden" name="id" value={category.id} /><DestructiveSubmitButton className="table-delete">Delete</DestructiveSubmitButton></form></div></td></tr>)}</tbody></table>{categories.length === 0 && <p className="empty-state">No categories matched your search.</p>}</div></section></main>;
}
