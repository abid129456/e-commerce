import { z } from "zod";

const cartSchema = z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), variantId: z.string().regex(/^[a-f\d]{24}$/i).nullable(), quantity: z.number().int().min(1).max(50) })).max(100);
const wishlistSchema = z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(100);
const CART_KEY = "smartshop:guest-cart:v1";
const WISHLIST_KEY = "smartshop:guest-wishlist:v1";

export type GuestCartLine = z.infer<typeof cartSchema>[number];

export function readGuestCart(): GuestCartLine[] {
  try { const parsed = cartSchema.safeParse(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]")); return parsed.success ? parsed.data : []; }
  catch { return []; }
}

export function writeGuestCart(items: GuestCartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cartSchema.parse(items)));
  window.dispatchEvent(new Event("smartshop:cart-change"));
}

export function readGuestWishlist() {
  try { const parsed = wishlistSchema.safeParse(JSON.parse(localStorage.getItem(WISHLIST_KEY) ?? "[]")); return parsed.success ? [...new Set(parsed.data)] : []; }
  catch { return []; }
}

export function writeGuestWishlist(ids: string[]) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistSchema.parse([...new Set(ids)])));
  window.dispatchEvent(new Event("smartshop:wishlist-change"));
}

export function clearGuestCart() { writeGuestCart([]); }
export function clearGuestWishlist() { writeGuestWishlist([]); }
