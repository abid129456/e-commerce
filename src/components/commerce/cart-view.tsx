"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { clearGuestCart, readGuestCart, writeGuestCart, type GuestCartLine } from "@/lib/guest-commerce";
import { formatTaka } from "@/lib/commerce";

type CartLine = { key: string; productId: string; variantId: string | null; quantity: number; issue?: "stock" | "unavailable" | null; product: { id: string; slug: string; name: string; price: number; image: string | null; stock: number; active: boolean }; variant: { label: string; value: string; sku?: string; priceAdjustment?: number } | null };

export function CartView() {
  const [items, setItems] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [working, setWorking] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);

  async function load(showLoading = true) {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/cart", { cache: "no-store" });
      if (response.ok) {
        let result = await response.json() as { items: { id: string; productId: string; variantId: string | null; variantKey: string; quantity: number; product: { id: string; slug: string; name: string; price: number; images: string[]; stock: number; isActive: boolean }; variant: { label: string; value: string; sku: string; priceAdjustment: number; stock: number; isActive: boolean } | null }[] };
        const guest = readGuestCart();
        if (guest.length) {
          const migration = await fetch("/api/cart/migrate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: guest }) });
          if (migration.ok) {
            clearGuestCart();
            const refreshed = await fetch("/api/cart", { cache: "no-store" });
            if (refreshed.ok) result = await refreshed.json();
            const details = await migration.json() as { skipped?: number; clamped?: number };
            if ((details.skipped ?? 0) + (details.clamped ?? 0) > 0) toast.message("Some saved items or quantities changed to match current stock.");
          } else toast.error("Some items saved on this device could not be merged yet.");
        }
        setAuthenticated(true);
        setItems(result.items.map((item) => ({ key: item.id, productId: item.productId, variantId: item.variantId, quantity: item.quantity, product: { id: item.product.id, slug: item.product.slug, name: item.product.name, price: item.product.price, image: item.product.images[0] ?? null, stock: item.variant?.stock ?? item.product.stock, active: item.product.isActive && (item.variant?.isActive ?? true) }, issue: item.quantity > (item.variant?.stock ?? item.product.stock) ? "stock" : null, variant: item.variant ? { label: item.variant.label, value: item.variant.value, sku: item.variant.sku, priceAdjustment: item.variant.priceAdjustment } : null })));
      } else if (response.status === 401) {
        setAuthenticated(false);
        const guest = readGuestCart();
        if (!guest.length) { setItems([]); setLoading(false); return; }
        const preview = await fetch("/api/cart/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: guest, strict: false }) });
        const result = await preview.json() as { items?: { productId: string; variantId: string | null; quantity: number; issue?: "stock" | "unavailable" | null; product: { id: string; slug: string; name: string; price: number; image: string | null; stock: number }; variant: { id: string; label: string; value: string; sku: string; priceAdjustment?: number } | null }[]; message?: string };
        if (!preview.ok) throw new Error(result.message ?? "Could not load your saved cart.");
        setItems((result.items ?? []).map((item) => ({ key: `${item.productId}:${item.variantId ?? "default"}`, productId: item.productId, variantId: item.variantId, quantity: item.quantity, issue: item.issue, product: { ...item.product, active: item.issue !== "unavailable" }, variant: item.variant ? { ...item.variant } : null })));
      } else throw new Error("We could not load your cart.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We could not load your cart."); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  async function change(line: CartLine, quantity: number) {
    if (quantity === 0) {
      setRemoving(line.key);
      await new Promise((resolve) => window.setTimeout(resolve, 220));
    }
    setWorking(line.key);
    try {
      if (authenticated) {
        const response = await fetch("/api/cart", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: line.productId, variantId: line.variantId, quantity }) });
        const result = await response.json() as { message?: string };
        if (!response.ok) throw new Error(result.message ?? "Could not update this item.");
        await load(false);
      } else {
        const next: GuestCartLine[] = quantity === 0 ? readGuestCart().filter((item) => `${item.productId}:${item.variantId ?? "default"}` !== line.key) : readGuestCart().map((item) => `${item.productId}:${item.variantId ?? "default"}` === line.key ? { ...item, quantity } : item);
        if (quantity > 0) {
          const preview = await fetch("/api/cart/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: next, strict: false }) });
          const result = await preview.json() as { message?: string };
          if (!preview.ok) throw new Error(result.message ?? "That quantity is unavailable.");
        }
        writeGuestCart(next); await load(false);
      }
      if (quantity === 0) toast.success("Removed from your cart.");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Cart update failed."); }
    setRemoving(null);
    setWorking(null);
  }

  if (loading) return <div className="cart-skeleton-list" aria-label="Loading cart"><div /><div /><div /></div>;
  if (error) return <section className="commerce-empty"><h2>We couldn&apos;t load your cart</h2><p>{error}</p><button className="commerce-secondary" onClick={() => void load()}>Try again</button></section>;
  if (!items.length) return <section className="commerce-empty cart-empty"><span className="cart-empty-mark">S</span><h2>Your bag is waiting</h2><p>Find a thoughtful little something to make your day.</p><Link className="commerce-primary" href="/shop">Continue shopping</Link></section>;
  const subtotal = items.reduce((sum, item) => sum + (item.product.price + (item.variant?.priceAdjustment ?? 0)) * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return <div className="cart-layout"><section className="cart-lines"><div className="cart-lines-heading"><span>{itemCount} item{itemCount === 1 ? "" : "s"}</span><span>Unit price</span></div>{items.map((item) => {
    const unitPrice = item.product.price + (item.variant?.priceAdjustment ?? 0);
    return <article className={`cart-line${removing === item.key ? " is-removing" : ""}`} data-working={working === item.key || undefined} key={item.key}><Link href={`/products/${item.product.slug}`} className="cart-line-image">{item.product.image ? <Image src={item.product.image} alt={item.product.name} fill sizes="100px" unoptimized /> : <span>SmartShop</span>}</Link><div className="cart-line-main"><Link href={`/products/${item.product.slug}`}><h2>{item.product.name}</h2></Link>{item.variant && <small>{item.variant.label}: {item.variant.value} · {item.variant.sku}</small>}{item.issue === "stock" && <small className="cart-line-error">Only {item.product.stock} available. Adjust the quantity to continue.</small>}{(!item.product.active || item.issue === "unavailable") && <small className="cart-line-error">This item is no longer available. Remove it to continue.</small>}<div className="cart-quantity"><button type="button" aria-label="Decrease quantity" disabled={working === item.key || removing === item.key || item.quantity <= 1} onClick={() => void change(item, item.quantity - 1)}><Minus size={13} /></button><span key={`quantity-${item.quantity}`}>{item.quantity}</span><button type="button" aria-label="Increase quantity" disabled={working === item.key || removing === item.key || item.quantity >= item.product.stock} onClick={() => void change(item, item.quantity + 1)}><Plus size={13} /></button></div><button className="cart-remove" type="button" disabled={working === item.key || removing === item.key} onClick={() => void change(item, 0)}><Trash2 size={13} /> Remove</button></div><div className="cart-line-price"><span>{formatTaka(unitPrice)}</span><strong key={`price-${item.quantity}`}>{formatTaka(unitPrice * item.quantity)}</strong></div></article>;
  })}<Link className="commerce-text-button" href="/shop">← Continue shopping</Link></section><aside className="commerce-panel cart-summary"><span className="commerce-eyebrow">ORDER SUMMARY</span><h2>Your good things</h2><div className="summary-total"><span>Items ({itemCount})</span><strong>{formatTaka(subtotal)}</strong></div><div className="summary-grand"><span>Subtotal</span><strong>{formatTaka(subtotal)}</strong></div><p className="summary-note">Shipping and coupons are calculated at checkout.</p>{items.some((item) => item.issue || !item.product.active || item.quantity > item.product.stock) ? <button className="commerce-primary" type="button" disabled>Resolve unavailable items to continue</button> : <Link className="commerce-primary" href="/checkout">Proceed to checkout</Link>}<small>Secure checkout · Server-verified pricing</small></aside></div>;
}
