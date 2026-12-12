import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireRoles } from "@/lib/authz";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false, noarchive: true } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRoles("ADMIN", "MANAGER");
  return <div className="admin-shell"><aside className="admin-sidebar"><a href="/admin/dashboard" className="admin-logo"><span>✳</span> smartshop <small>ADMIN</small></a><AdminNav role={user.role} /><div className="admin-account"><span className="admin-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.role.toLowerCase()}</small></span></div></aside><div className="admin-main"><header className="admin-topbar"><a href="/" target="_blank" rel="noreferrer">View storefront ↗</a><span>Good things, running smoothly.</span></header>{children}</div></div>;
}
