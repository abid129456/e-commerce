import Link from "next/link";
import { ArrowUpRight, Boxes, Tags, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/authz";

export default async function AdminDashboardPage() {
  const currentUser = await requireRoles("ADMIN", "MANAGER");
  const [products, categories, customers, recentUsers] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, email: true, role: true, status: true, createdAt: true } }),
  ]);

  return <main className="container container-wide admin-content"><div className="admin-heading"><div><span className="admin-kicker">SMARTSHOP / OVERVIEW</span><h1>Good morning, {currentUser.name.split(" ")[0]}.</h1><p>Here&apos;s a little look at how things are going.</p></div><span className="role-pill">{currentUser.role}</span></div><section className="stat-grid"><article className="stat-card"><span><Boxes size={18} /></span><small>TOTAL PRODUCTS</small><strong>{products}</strong><Link href="/admin/products">Manage products <ArrowUpRight size={13} /></Link></article><article className="stat-card"><span><Tags size={18} /></span><small>TOTAL CATEGORIES</small><strong>{categories}</strong><Link href="/admin/categories">Manage categories <ArrowUpRight size={13} /></Link></article><article className="stat-card"><span><Users size={18} /></span><small>TOTAL CUSTOMERS</small><strong>{customers}</strong>{currentUser.role === "ADMIN" ? <Link href="/admin/users">View customers <ArrowUpRight size={13} /></Link> : <span className="stat-note">Customer accounts</span>}</article></section><div className="admin-dashboard-grid"><section className="admin-panel"><div className="panel-heading"><div><span className="admin-kicker">JUST ARRIVED</span><h2>Recent users</h2></div>{currentUser.role === "ADMIN" && <Link href="/admin/users" className="panel-link">All users <ArrowUpRight size={14} /></Link>}</div>{recentUsers.length ? <div className="recent-users">{recentUsers.map((user) => <div className="recent-user" key={user.id}><span className="admin-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="recent-user-info"><strong>{user.name}</strong><small>{user.email}</small></span><span className={`status-pill ${user.status === "ACTIVE" ? "is-active" : "is-blocked"}`}>{user.status.toLowerCase()}</span><small className="recent-date">{user.createdAt.toLocaleDateString()}</small></div>)}</div> : <p className="empty-state">No accounts yet. New customers will appear here.</p>}</section><section className="admin-panel quick-actions"><span className="admin-kicker">MAKE SOMETHING HAPPEN</span><h2>Quick actions</h2><p>Keep the good things coming.</p><Link href="/admin/products?new=1">Add a product <ArrowUpRight size={15} /></Link><Link href="/admin/categories?new=1">Create a category <ArrowUpRight size={15} /></Link>{currentUser.role === "ADMIN" && <Link href="/admin/users">Review customers <ArrowUpRight size={15} /></Link>}</section></div></main>;
}
