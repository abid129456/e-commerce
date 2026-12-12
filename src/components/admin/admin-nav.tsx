"use client";

import { signOut } from "next-auth/react";
import { BadgePercent, Boxes, LayoutDashboard, LogOut, PackageCheck, Tags, Users } from "lucide-react";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";

const items = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Boxes },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/orders", label: "Orders", icon: PackageCheck },
];

export function AdminNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const links = role === "ADMIN" ? [...items, { href: "/admin/coupons", label: "Coupons", icon: BadgePercent }, { href: "/admin/users", label: "Customers & users", icon: Users }] : items;
  return <nav className="admin-nav" aria-label="Admin navigation"><span className="admin-nav-label">WORKSPACE</span>{links.map(({ href, label, icon: Icon }) => <a key={href} href={href} className={pathname === href ? "selected" : ""}><Icon size={17} /> {label}</a>)}<button className="admin-logout" onClick={() => signOut({ redirectTo: "/" })}><LogOut size={17} /> Sign out</button></nav>;
}
