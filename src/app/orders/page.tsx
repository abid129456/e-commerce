import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { formatTaka } from "@/lib/commerce";

export const metadata: Metadata = { title: "Your orders", robots: { index: false, follow: false } };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ cart?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const orders = await prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, orderNumber: true, status: true, paymentStatus: true, total: true, createdAt: true, _count: { select: { items: true } } } });
  return <main className="container container-commerce commerce-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/">Store</Link><span>›</span><strong>My orders</strong></nav></header><div className="commerce-intro"><span className="commerce-eyebrow">SMARTSHOP / YOUR ACCOUNT</span><h1>Your <em>orders.</em></h1><p>Every good thing you&apos;ve found, all in one place.</p></div>{params.cart === "empty" && <div className="commerce-empty"><p>Your cart is empty. Add an item to checkout.</p><Link className="commerce-text-button" href="/#shop">Explore the shop →</Link></div>}<section className="commerce-panel"><div className="order-list">{orders.map((order) => <Link className="order-row" key={order.id} href={`/orders/${order.id}`}><span><strong>{order.orderNumber}</strong><small>{order.createdAt.toLocaleDateString()} · {order._count.items} item(s)</small></span><span>{order.status.toLowerCase()}</span><strong>{formatTaka(order.total)} · {order.paymentStatus.toLowerCase()}</strong></Link>)}{orders.length === 0 && <p className="empty-state">You haven&apos;t placed an order yet.</p>}</div></section></main>;
}
