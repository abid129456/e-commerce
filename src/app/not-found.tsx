import Link from "next/link";

export default function NotFound() {
  return <main className="container container-commerce commerce-empty"><span className="commerce-eyebrow">SMARTSHOP / NOT FOUND</span><h1>This page wandered off.</h1><p>The link may be out of date, or the item is no longer available.</p><Link className="commerce-primary" href="/shop">Browse the shop</Link></main>;
}
