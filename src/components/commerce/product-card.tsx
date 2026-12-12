import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/commerce/add-to-cart-button";
import { WishlistButton } from "@/components/commerce/wishlist-button";
import { formatTaka } from "@/lib/commerce";

export type CatalogProduct = {
  id: string; slug: string; name: string; description?: string; price: number; comparePrice: number | null; stock: number; images: string[];
  category: { name: string }; variants: { id: string; stock: number; isActive: boolean }[];
};

export function CatalogProductCard({ product }: { product: CatalogProduct }) {
  const variantStock = product.variants.length ? product.variants.filter((variant) => variant.isActive).reduce((sum, variant) => sum + variant.stock, 0) : product.stock;
  const available = variantStock > 0;
  return <article className="catalog-card"><Link href={`/products/${product.slug}`} className="catalog-card-image" aria-label={`View ${product.name}`}><Image src={product.images[0] ?? "/product-placeholder.svg"} alt={product.name} fill sizes="(max-width: 720px) 50vw, (max-width: 1050px) 33vw, 25vw" unoptimized /><span className="catalog-stock">{available ? "IN STOCK" : "SOLD OUT"}</span></Link><div className="catalog-card-copy"><span className="catalog-category">{product.category.name}</span><Link href={`/products/${product.slug}`}><h2>{product.name}</h2></Link><div className="catalog-card-price"><strong>{formatTaka(product.price)}</strong>{product.comparePrice && <del>{formatTaka(product.comparePrice)}</del>}</div><div className="catalog-card-actions">{product.variants.some((variant) => variant.isActive) ? <Link className="commerce-add-button" href={`/products/${product.slug}`}>Choose options</Link> : <AddToCartButton productId={product.id} disabled={!available} compact />}<WishlistButton productId={product.id} compact /></div></div></article>;
}
