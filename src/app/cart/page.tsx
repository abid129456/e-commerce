import Link from "next/link";
import type { Metadata } from "next";
import { CartView } from "@/components/commerce/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false, follow: false } };

export default function CartPage() {
  return <main className="container container-commerce commerce-page cart-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/shop">Shop</Link><span>›</span><strong>Your bag</strong></nav></header><div className="commerce-intro"><span className="commerce-eyebrow">SMARTSHOP / YOUR BAG</span><h1>A few good <em>things.</em></h1><p>Review your picks before they make their way to you.</p></div><CartView /></main>;
}
