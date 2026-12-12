import Link from "next/link";
import type { Metadata } from "next";
import { AddressManager } from "@/components/addresses/address-manager";
import { requireUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Your addresses", robots: { index: false, follow: false } };

export default async function AddressesPage() {
  const user = await requireUser();
  const addresses = await prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return <main className="container container-commerce commerce-page"><header className="commerce-header"><Link href="/" className="brand">smart<span className="brand-light">shop</span></Link><nav><Link href="/orders">My orders</Link><span>›</span><strong>Addresses</strong></nav></header><div className="commerce-intro"><span className="commerce-eyebrow">SMARTSHOP / YOUR ACCOUNT</span><h1>Your <em>addresses.</em></h1><p>Keep your delivery details up to date.</p></div><AddressManager initial={addresses} /></main>;
}
