import Link from "next/link";
import type { Metadata } from "next";
import { WishlistView } from "@/components/commerce/wishlist-view";

export const metadata: Metadata = { title: "Your wishlist", robots: { index: false, follow: false } };

export default function WishlistPage() {
  return <main className="container container-commerce commerce-page wishlist-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/shop">Shop</Link><span>›</span><strong>Wishlist</strong></nav></header><div className="commerce-intro"><span className="commerce-eyebrow">SMARTSHOP / SAVED FINDS</span><h1>Keep a little <em>list.</em></h1><p>Good finds, saved for another day.</p></div><WishlistView /></main>;
}
