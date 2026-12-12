import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPurchase } from "@/components/commerce/product-purchase";
import { formatTaka } from "@/lib/commerce";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
type ProductParams = { slug: string };
export async function generateMetadata({ params }: { params: Promise<ProductParams> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({ where: { slug, isActive: true, category: { isActive: true } }, select: { name: true, description: true, images: true, price: true, sku: true } });
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    alternates: { canonical: `/products/${slug}` },
    openGraph: { type: "website", title: product.name, description: product.description.slice(0, 160), images: product.images[0] ? [{ url: product.images[0], alt: product.name }] : undefined },
    other: { "product:price:amount": product.price.toFixed(2), "product:price:currency": "BDT", "product:retailer_item_id": product.sku },
  };
}
export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findFirst({ where: { slug, isActive: true, category: { isActive: true } }, include: { category: { select: { name: true } }, variants: { orderBy: [{ label: "asc" }, { value: "asc" }] } } });
  if (!product) notFound();
  const activeVariants = product.variants.filter((variant) => variant.isActive);
  const available = product.variants.length ? activeVariants.some((variant) => variant.stock > 0) : product.stock > 0;
  const startingPrice = activeVariants.length ? Math.min(...activeVariants.map((variant) => product.price + variant.priceAdjustment)) : product.price;
  return <main className="container container-commerce commerce-page product-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/shop">Shop</Link><span>›</span><Link href="/cart">Bag</Link></nav></header><div className="product-detail-layout"><div className="product-detail-image">{product.images[0] ? <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 760px) 100vw, 55vw" priority unoptimized /> : <div className="product-image-placeholder">SmartShop</div>}</div><section className="product-detail-copy"><span className="commerce-eyebrow">{product.category.name}</span><h1>{product.name}</h1><div className="product-detail-price"><strong>{product.variants.length ? "From " : ""}{formatTaka(startingPrice)}</strong>{product.comparePrice && <del>{formatTaka(product.comparePrice)}</del>}</div><p>{product.description}</p><span className={`product-availability ${available ? "" : "is-sold-out"}`}>{available ? "Available to ship" : "Currently sold out"}</span><ProductPurchase productId={product.id} productPrice={product.price} variants={activeVariants} productStock={product.variants.length ? 0 : product.stock} /><div className="product-detail-note">Secure checkout · Easy returns · Thoughtfully packed</div></section></div><Link className="commerce-text-button" href="/shop">← Continue shopping</Link></main>;
}
