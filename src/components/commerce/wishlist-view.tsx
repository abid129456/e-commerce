"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AddToCartButton } from "@/components/commerce/add-to-cart-button";
import { clearGuestWishlist, readGuestWishlist, writeGuestWishlist } from "@/lib/guest-commerce";
import { formatTaka } from "@/lib/commerce";

type WishVariant = { id: string; label: string; value: string; priceAdjustment: number; stock: number };
type WishProduct = { id: string; slug: string; name: string; price: number; comparePrice: number | null; stock: number; images: string[]; variants?: (WishVariant & { isActive?: boolean })[] };

function SavedProduct({ product, remove }: { product: WishProduct; remove: (id: string) => Promise<void> }) {
  const allVariants = product.variants ?? [];
  const variants = allVariants.filter((variant) => variant.isActive !== false);
  const hasVariants = allVariants.length > 0;
  const [variantId, setVariantId] = useState(variants[0]?.id ?? null);
  const selected = variants.find((variant) => variant.id === variantId);
  return <article className="catalog-card" key={product.id}>
    <Link href={`/products/${product.slug}`} className="catalog-card-image">{product.images[0] && <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 720px) 50vw, 25vw" unoptimized />}<span className="catalog-stock">{(hasVariants ? variants.some((variant) => variant.stock > 0) : product.stock > 0) ? "IN STOCK" : "SOLD OUT"}</span></Link>
    <div className="catalog-card-copy"><Link href={`/products/${product.slug}`}><h2>{product.name}</h2></Link><div className="catalog-card-price"><strong>{formatTaka(product.price + (selected?.priceAdjustment ?? 0))}</strong>{product.comparePrice && <del>{formatTaka(product.comparePrice)}</del>}</div>
      {hasVariants && variants.length > 0 && <label className="variant-select">{variants[0].label}<select value={variantId ?? ""} onChange={(event) => setVariantId(event.target.value)}>{variants.map((variant) => <option key={variant.id} value={variant.id} disabled={variant.stock <= 0}>{variant.value}{variant.stock <= 0 ? " (sold out)" : ""}</option>)}</select></label>}
      <div className="catalog-card-actions"><AddToCartButton productId={product.id} variantId={selected?.id ?? null} disabled={hasVariants ? !selected || selected.stock <= 0 : product.stock <= 0} compact onAdded={() => void remove(product.id)} /><button className="commerce-heart is-compact" type="button" onClick={() => void remove(product.id)} aria-label="Remove from wishlist"><Trash2 size={15} /></button></div>
    </div>
  </article>;
}

export function WishlistView() {
  const [items, setItems] = useState<WishProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/wishlist", { cache: "no-store" });
      if (response.ok) {
        let result = await response.json() as { items: { product: WishProduct & { isActive: boolean } }[] };
        const guest = readGuestWishlist();
        if (guest.length) {
          const migration = await fetch("/api/wishlist/migrate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds: guest }) });
          if (migration.ok) {
            clearGuestWishlist();
            const refreshed = await fetch("/api/wishlist", { cache: "no-store" });
            if (refreshed.ok) result = await refreshed.json();
          } else toast.error("Some saved items could not be merged yet.");
        }
        setAuthenticated(true); setItems(result.items.filter((item) => item.product.isActive).map((item) => item.product));
      } else if (response.status === 401) {
        setAuthenticated(false);
        const productIds = readGuestWishlist();
        if (!productIds.length) { setItems([]); setLoading(false); return; }
        const preview = await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds }) });
        const result = await preview.json() as { items?: WishProduct[]; message?: string };
        if (!preview.ok) throw new Error(result.message ?? "Could not load your saved items.");
        setItems(result.items ?? []);
      } else throw new Error("Could not load your wishlist.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load your wishlist."); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  async function remove(productId: string) {
    if (authenticated) {
      const response = await fetch("/api/wishlist", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, action: "remove" }) });
      if (!response.ok) { toast.error("Could not remove this item."); return; }
    } else writeGuestWishlist(readGuestWishlist().filter((id) => id !== productId));
    setItems((current) => current.filter((item) => item.id !== productId));
    toast.success("Removed from your wishlist.");
    window.dispatchEvent(new Event("smartshop:wishlist-change"));
  }
  if (loading) return <div className="cart-skeleton-list" aria-label="Loading wishlist"><div /><div /><div /></div>;
  if (error) return <section className="commerce-empty"><h2>We couldn&apos;t load your wishlist</h2><p>{error}</p><button className="commerce-secondary" onClick={() => void load()}>Try again</button></section>;
  if (!items.length) return <section className="commerce-empty cart-empty"><Heart size={27} /><h2>Your wishlist is a blank page</h2><p>Save the things you want to come back to.</p><Link className="commerce-primary" href="/shop">Explore the shop</Link></section>;
  return <div className="catalog-grid wishlist-grid">{items.map((product) => <SavedProduct product={product} remove={remove} key={product.id} />)}</div>;
}
