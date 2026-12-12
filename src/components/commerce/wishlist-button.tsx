"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { readGuestWishlist, writeGuestWishlist } from "@/lib/guest-commerce";

export function WishlistButton({ productId, compact = false }: { productId: string; compact?: boolean }) {
  const [working, setWorking] = useState(false);
  async function add() {
    setWorking(true);
    try {
      const response = await fetch("/api/wishlist", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, action: "add" }) });
      if (response.ok) { toast.success("Saved to your wishlist."); window.dispatchEvent(new Event("smartshop:wishlist-change")); setWorking(false); return; }
      if (response.status !== 401) { const result = await response.json() as { message?: string }; toast.error(result.message ?? "Could not save this item."); setWorking(false); return; }
      const next = [...new Set([...readGuestWishlist(), productId])];
      const preview = await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds: next }) });
      if (!preview.ok) { toast.error("This product is no longer available."); setWorking(false); return; }
      writeGuestWishlist(next); toast.success("Saved to your wishlist on this device.");
    } catch { toast.error("Could not update your wishlist. Try again."); }
    setWorking(false);
  }
  return <button type="button" className={compact ? "commerce-heart is-compact" : "commerce-heart"} onClick={add} disabled={working} aria-label="Add to wishlist"><Heart size={16} /></button>;
}
