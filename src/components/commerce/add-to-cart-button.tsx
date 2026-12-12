"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { readGuestCart, writeGuestCart } from "@/lib/guest-commerce";

export function AddToCartButton({ productId, variantId = null, quantity = 1, disabled = false, compact = false, onAdded }: { productId: string; variantId?: string | null; quantity?: number; disabled?: boolean; compact?: boolean; onAdded?: () => void }) {
  const [working, setWorking] = useState(false);
  async function add() {
    setWorking(true);
    try {
      const response = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, variantId, quantity }) });
      if (response.ok) { toast.success("Added to your cart."); window.dispatchEvent(new Event("smartshop:cart-change")); onAdded?.(); setWorking(false); return; }
      const result = await response.json() as { message?: string };
      if (response.status !== 401) { toast.error(result.message ?? "Could not add this item."); setWorking(false); return; }
      const current = readGuestCart();
      const key = `${productId}:${variantId ?? "default"}`;
      const existing = current.find((item) => `${item.productId}:${item.variantId ?? "default"}` === key);
      const next = existing ? current.map((item) => item === existing ? { ...item, quantity: item.quantity + quantity } : item) : [...current, { productId, variantId, quantity }];
      const preview = await fetch("/api/cart/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: next, strict: true }) });
      const previewResult = await preview.json() as { message?: string };
      if (!preview.ok) { toast.error(previewResult.message ?? "This quantity is unavailable."); setWorking(false); return; }
      writeGuestCart(next);
      toast.success("Saved in your cart on this device."); onAdded?.();
    } catch { toast.error("Could not update your cart. Try again."); }
    setWorking(false);
  }
  return <button type="button" className={compact ? "commerce-add-button is-compact" : "commerce-add-button"} onClick={add} disabled={disabled || working} aria-label="Add to cart">{working ? <span className="commerce-spinner" /> : <ShoppingBag size={16} />}{compact ? null : working ? "Adding…" : "Add to cart"}</button>;
}
