import type { Metadata } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/navigation/site-header";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-body" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "SmartShop — Shop Smart, Live Better!", template: "%s | SmartShop" },
  description: "Thoughtful finds for the way you live. Discover everyday essentials, beautifully chosen.",
  openGraph: { type: "website", siteName: "SmartShop", title: "SmartShop — Shop Smart, Live Better!", description: "Thoughtful finds for the way you live." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" className={`${dmSans.variable} ${manrope.variable}`} suppressHydrationWarning><body><Providers><SiteHeader />{children}</Providers></body></html>;
}
