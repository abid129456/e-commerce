"use client";

import { useState } from "react";
import { AddToCartButton } from "@/components/commerce/add-to-cart-button";
import { WishlistButton } from "@/components/commerce/wishlist-button";
import { formatTaka } from "@/lib/commerce";

type Variant = { id: string; label: string; value: string; sku: string; priceAdjustment: number; stock: number };
export function ProductPurchase({ productId, productPrice, variants, productStock }: { productId: string; productPrice: number; variants: Variant[]; productStock: number }) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const selected = variants.find((variant) => variant.id === variantId);
  const stock = selected?.stock ?? productStock;
  return <div className="product-purchase">{variants.length > 0 && <label className="variant-select">{variants[0].label}<select value={variantId ?? ""} onChange={(event) => { setVariantId(event.target.value); setQuantity(1); }}>{variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.value}{variant.stock === 0 ? " — sold out" : ""}</option>)}</select></label>}{selected && <p className="selected-variant-price">Selected price <strong>{formatTaka(productPrice + selected.priceAdjustment)}</strong></p>}<label className="variant-select">Quantity<select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>{Array.from({ length: Math.min(stock, 50) }, (_, index) => index + 1).map((value) => <option value={value} key={value}>{value}</option>)}</select></label><div className="product-purchase-actions"><AddToCartButton productId={productId} variantId={variantId} quantity={quantity} disabled={stock === 0} /><WishlistButton productId={productId} /></div><small>{stock > 0 ? `${stock} available` : "Currently unavailable"}{selected ? ` · SKU ${selected.sku}` : ""}</small></div>;
}
