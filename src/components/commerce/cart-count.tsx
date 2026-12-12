"use client";

import { useEffect, useState } from "react";
import { readGuestCart } from "@/lib/guest-commerce";

export function CartCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/cart", { cache: "no-store" });
        if (response.ok) {
          const result = await response.json() as { items: { quantity: number }[] };
          if (active) setCount(result.items.reduce((total, item) => total + item.quantity, 0));
          return;
        }
      } catch { /* guest fallback below */ }
      if (active) setCount(readGuestCart().reduce((total, item) => total + item.quantity, 0));
    };
    void refresh();
    window.addEventListener("smartshop:cart-change", refresh);
    window.addEventListener("storage", refresh);
    return () => { active = false; window.removeEventListener("smartshop:cart-change", refresh); window.removeEventListener("storage", refresh); };
  }, []);
  return <span aria-label={`${count} items in cart`}>{count > 99 ? "99+" : count}</span>;
}
