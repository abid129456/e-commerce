import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return { rules: [{ userAgent: "*", allow: ["/", "/shop", "/products/"], disallow: ["/admin/", "/api/", "/checkout", "/orders/", "/addresses", "/cart", "/wishlist", "/login", "/register"] }], sitemap: new URL("/sitemap.xml", base).toString() };
}
