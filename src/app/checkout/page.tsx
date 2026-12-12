import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { requireUser } from "@/lib/authz";
import { shippingRates } from "@/lib/commerce";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const [addresses, cart] = await Promise.all([
    prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
    prisma.cart.findUnique({ where: { userId: user.id }, include: { items: { include: { product: { select: { id: true, name: true, price: true, stock: true, images: true, isActive: true } }, variant: { select: { label: true, value: true, priceAdjustment: true, stock: true, isActive: true } } } } } }),
  ]);
  if (!cart?.items.length) redirect("/orders?cart=empty");
  return <main className="container container-commerce commerce-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/">Store</Link><span>›</span><strong>Checkout</strong></nav></header><div className="commerce-intro"><span className="commerce-eyebrow">SMARTSHOP / CHECKOUT</span><h1>Almost <em>yours.</em></h1><p>Review your order and tell us where to send the good things.</p></div><CheckoutForm addresses={addresses} items={cart.items} customer={{ name: user.name, email: user.email }} shippingRates={shippingRates} /></main>;
}
