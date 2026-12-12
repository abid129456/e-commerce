import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProductAction } from "@/app/admin/products/actions";
import { ProductForm } from "@/components/admin/product-form";
import { DestructiveSubmitButton } from "@/components/admin/submit-button";
import { requireRoles } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { formatTaka } from "@/lib/commerce";

type Params = { q?: string; category?: string; status?: string; page?: string; edit?: string; new?: string; error?: string; saved?: string };
const pageSize = 10;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireRoles("ADMIN", "MANAGER");
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const page = Math.max(1, Number(params.page) || 1);
  const isActive = params.status === "active" ? true : params.status === "inactive" ? false : undefined;
  const categoryId = params.category || undefined;
  const where = { ...(isActive === undefined ? {} : { isActive }), ...(categoryId ? { categoryId } : {}), ...(query ? { OR: [{ name: { contains: query, mode: "insensitive" as const } }, { sku: { contains: query, mode: "insensitive" as const } }, { slug: { contains: query, mode: "insensitive" as const } }] } : {}) };
  const [count, categories, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { category: { select: { name: true } } } }),
  ]);
  let editing = null;
  if (params.edit) {
    if (!/^[a-f\d]{24}$/i.test(params.edit)) notFound();
    editing = await prisma.product.findUnique({ where: { id: params.edit }, include: { variants: true } });
    if (!editing) notFound();
  }
  const showForm = Boolean(params.new) || Boolean(editing);
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const errorText: Record<string, string> = { invalid: "Check the form fields and ensure every image is a valid HTTPS URL.", category: "Select an existing category.", duplicate: "That slug or SKU is already in use.", save: "We could not save this product. Please try again.", delete: "We could not delete this product. Please refresh and try again." };

  return <main className="container container-wide admin-content"><div className="admin-heading"><div><span className="admin-kicker">SMARTSHOP / CATALOG</span><h1>Products</h1><p>Thoughtful finds, all in one place. {count} product{count === 1 ? "" : "s"}.</p></div><Link href="/admin/products?new=1" className="admin-primary">+ Add product</Link></div>{params.saved && <p className="admin-notice success">Your product changes were saved.</p>}{params.error && <p className="admin-notice error">{errorText[params.error] ?? "The request could not be completed."}</p>}{showForm && <section className="admin-panel form-panel"><div className="panel-heading"><div><span className="admin-kicker">PRODUCT DETAILS</span><h2>{editing ? "Edit product" : "Add a product"}</h2></div></div>{categories.length ? <ProductForm product={editing ?? undefined} variants={editing?.variants} categories={categories} /> : <p className="empty-state">Create a category before adding products.</p>}</section>}<section className="admin-panel"><form className="admin-filters" method="get"><input name="q" defaultValue={query} placeholder="Search products, SKU, or slug" aria-label="Search products" /><select name="category" defaultValue={categoryId ?? ""}><option value="">All categories</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select><select name="status" defaultValue={params.status ?? "all"}><option value="all">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></select><button className="admin-secondary">Filter</button></form><div className="table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><strong>{product.name}</strong><small className="table-subtext">{product.slug}</small></td><td>{product.sku}</td><td>{product.category.name}</td><td>{formatTaka(product.price)}</td><td><span className={product.stock < 5 ? "stock-low" : ""}>{product.stock}</span></td><td><span className={`status-pill ${product.isActive ? "is-active" : "is-blocked"}`}>{product.isActive ? "active" : "inactive"}</span></td><td><div className="table-actions"><Link href={`/admin/products?edit=${product.id}`}>Edit</Link><form action={deleteProductAction}><input type="hidden" name="id" value={product.id} /><DestructiveSubmitButton className="table-delete">Delete</DestructiveSubmitButton></form></div></td></tr>)}</tbody></table>{products.length === 0 && <p className="empty-state">No products match these filters.</p>}</div><div className="pagination"><span>Page {Math.min(page, pageCount)} of {pageCount}</span><div>{page > 1 && <Link href={`/admin/products?page=${page - 1}&q=${encodeURIComponent(query)}&status=${params.status ?? "all"}${categoryId ? `&category=${categoryId}` : ""}`}>← Previous</Link>}{page < pageCount && <Link href={`/admin/products?page=${page + 1}&q=${encodeURIComponent(query)}&status=${params.status ?? "all"}${categoryId ? `&category=${categoryId}` : ""}`}>Next →</Link>}</div></div></section></main>;
}
