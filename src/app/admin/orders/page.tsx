import Link from "next/link";
import { requireRoles } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { formatTaka } from "@/lib/commerce";

const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireRoles("ADMIN", "MANAGER");
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const status = statuses.includes(params.status as (typeof statuses)[number]) ? params.status as (typeof statuses)[number] : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const where = { ...(status ? { status } : {}), ...(query ? { OR: [{ orderNumber: { contains: query, mode: "insensitive" as const } }, { customerEmail: { contains: query, mode: "insensitive" as const } }, { customerName: { contains: query, mode: "insensitive" as const } }] } : {}) };
  const [count, orders] = await Promise.all([prisma.order.count({ where }), prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 20, take: 20, select: { id: true, orderNumber: true, customerName: true, customerEmail: true, status: true, paymentStatus: true, paymentMethod: true, total: true, createdAt: true } })]);
  const pageCount = Math.max(1, Math.ceil(count / 20));
  return <main className="container container-wide admin-content"><div className="admin-heading"><div><span className="admin-kicker">SMARTSHOP / FULFILLMENT</span><h1>Orders</h1><p>{count} order{count === 1 ? "" : "s"} across all statuses.</p></div></div><section className="admin-panel"><form className="admin-filters" method="get"><input name="q" defaultValue={query} placeholder="Order number, customer name or email" /><select name="status" defaultValue={status ?? "all"}><option value="all">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select><button className="admin-secondary">Search</button></form><div className="table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>STATUS</th><th>PAYMENT</th><th>TOTAL</th><th>PLACED</th><th></th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td>{order.customerName}<small className="table-subtext">{order.customerEmail}</small></td><td><span className="role-pill">{order.status}</span></td><td>{order.paymentMethod}<small className="table-subtext">{order.paymentStatus}</small></td><td>{formatTaka(order.total)}</td><td>{order.createdAt.toLocaleDateString()}</td><td><Link href={`/admin/orders/${order.id}`}>Details</Link></td></tr>)}</tbody></table>{orders.length === 0 && <p className="empty-state">No orders matched these filters.</p>}</div><div className="pagination"><span>Page {Math.min(page, pageCount)} of {pageCount}</span><div>{page > 1 && <Link href={`/admin/orders?page=${page - 1}&q=${encodeURIComponent(query)}&status=${status ?? "all"}`}>← Previous</Link>}{page < pageCount && <Link href={`/admin/orders?page=${page + 1}&q=${encodeURIComponent(query)}&status=${status ?? "all"}`}>Next →</Link>}</div></div></section></main>;
}
