import type { Metadata } from "next";
import Link from "next/link";
import { CatalogProductCard } from "@/components/commerce/product-card";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Shop thoughtful finds",
  description: "Browse SmartShop's active catalog of thoughtfully chosen everyday products.",
  alternates: { canonical: "/shop" },
};

type Params = { q?: string; category?: string; sort?: string; page?: string };
const PAGE_SIZE = 24;
export default async function ShopPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query = (params.q?.trim() ?? "").slice(0, 100);
  const categorySlug = params.category?.slice(0, 120);
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) ? Math.min(Math.max(parsedPage, 1), 10000) : 1;
  const sort = ["newest", "price-asc", "price-desc"].includes(params.sort ?? "") ? params.sort : "featured";
  const where = {
    isActive: true,
    ...(categorySlug ? { category: { slug: categorySlug, isActive: true } } : {}),
    ...(query ? { OR: [{ name: { contains: query, mode: "insensitive" as const } }, { description: { contains: query, mode: "insensitive" as const } }] } : {}),
  };
  const orderBy = sort === "price-asc" ? [{ price: "asc" as const }, { id: "asc" as const }]
    : sort === "price-desc" ? [{ price: "desc" as const }, { id: "asc" as const }]
    : sort === "newest" ? [{ createdAt: "desc" as const }, { id: "asc" as const }]
    : [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }];
  const [categories, products, count] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } }),
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { category: { select: { name: true } }, variants: { select: { id: true, stock: true, isActive: true } } } }),
    prisma.product.count({ where }),
  ]);
  const pageCount = Math.ceil(count / PAGE_SIZE);
  function pageHref(nextPage: number) {
    const queryParams = new URLSearchParams();
    if (query) queryParams.set("q", query);
    if (categorySlug) queryParams.set("category", categorySlug);
    if (sort !== "featured") queryParams.set("sort", sort!);
    queryParams.set("page", String(nextPage));
    return `/shop?${queryParams.toString()}`;
  }
  return <main className="container container-commerce commerce-page shop-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/cart">Bag</Link><span>›</span><strong>Shop</strong></nav></header><div className="commerce-intro"><span className="commerce-eyebrow">SMARTSHOP / THE CATALOG</span><h1>Good things, <em>chosen well.</em></h1><p>Thoughtful finds for the way you live.</p></div><div className="shop-controls"><form className="shop-search"><input name="q" maxLength={100} defaultValue={query} placeholder="Search products" aria-label="Search products" /><select name="category" defaultValue={categorySlug ?? ""} aria-label="Filter by category"><option value="">All categories</option>{categories.map((category) => <option value={category.slug} key={category.id}>{category.name}</option>)}</select><select name="sort" defaultValue={sort} aria-label="Sort products"><option value="featured">Featured</option><option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select><button className="commerce-secondary">Search</button></form><div className="shop-category-links"><Link href="/shop">All</Link>{categories.map((category) => <Link href={`/shop?category=${encodeURIComponent(category.slug)}`} key={category.id}>{category.name}</Link>)}</div></div>{products.length ? <><div className="catalog-grid">{products.map((product) => <CatalogProductCard product={product} key={product.id} />)}</div><nav className="shop-pagination" aria-label="Catalog pages"><span>Page {page} of {Math.max(1, pageCount)} · {count} products</span><div>{page > 1 && <Link className="commerce-secondary" href={pageHref(page - 1)}>Previous</Link>}{page < pageCount && <Link className="commerce-secondary" href={pageHref(page + 1)}>Next</Link>}</div></nav></> : <section className="commerce-empty"><h2>No finds yet</h2><p>{query ? "Try another search or category." : "The catalog is waiting for its first products."}</p><Link className="commerce-text-button" href="/shop">Clear filters</Link></section>}</main>;
}
