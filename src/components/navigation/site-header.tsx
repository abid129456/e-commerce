"use client";

import { ArrowUpRight, Heart, Menu, Moon, Search, ShoppingBag, Sparkles, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { CartCount } from "@/components/commerce/cart-count";

const sectionLinks = [
  { label: "Categories", id: "categories" },
  { label: "Our story", id: "offers" },
  { label: "The journal", id: "journal" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    setMenuOpen(false);
    if (pathname !== "/") {
      setActiveSection("");
      return;
    }

    const updateHash = () => setActiveSection(window.location.hash.slice(1));
    updateHash();
    window.addEventListener("hashchange", updateHash);
    const sections = sectionLinks.map(({ id }) => document.getElementById(id)).filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.2, 0.5] });
    sections.forEach((section) => observer.observe(section));
    return () => {
      window.removeEventListener("hashchange", updateHash);
      observer.disconnect();
    };
  }, [pathname]);

  if (pathname.startsWith("/admin") || pathname === "/login" || pathname === "/register" || pathname.startsWith("/auth/")) return null;

  const isHome = pathname === "/";
  const isShop = pathname === "/shop" || pathname.startsWith("/products/");
  const darkMode = mounted && resolvedTheme === "dark";
  const sectionHref = (id: string) => isHome ? `#${id}` : `/#${id}`;

  return <>
    {isHome && <div className="announcement"><span>THOUGHTFUL FINDS FOR EVERYDAY</span><span className="announcement-code"><Link href="/shop">EXPLORE THE LIVE CATALOG</Link></span></div>}
    <header className="site-header" data-open={menuOpen || undefined}>
      <div className="container header-inner">
        <button type="button" className="mobile-menu" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link href="/" aria-label="SmartShop home" className="brand"><span className="brand-mark"><Sparkles size={18} strokeWidth={1.8} /></span><span>smart<span className="brand-light">shop</span><small>SHOP SMART, LIVE BETTER.</small></span></Link>
        <nav id="site-navigation" className="main-nav" aria-label="Main navigation" data-open={menuOpen || undefined}>
          <Link className={isHome && !activeSection ? "active" : ""} aria-current={isHome && !activeSection ? "page" : undefined} href="/">Home</Link>
          <Link className={isShop ? "active" : ""} aria-current={isShop ? "page" : undefined} href="/shop">Shop all</Link>
          {sectionLinks.map(({ label, id }) => <Link key={id} className={isHome && activeSection === id ? "active" : ""} aria-current={isHome && activeSection === id ? "location" : undefined} href={sectionHref(id)} onClick={() => { setActiveSection(id); setMenuOpen(false); }}>{label}</Link>)}
        </nav>
        <div className="header-actions">
          <Link href="/shop" className="icon-button search-toggle" aria-label="Search products"><Search size={20} /></Link>
          <Link href="/wishlist" className="icon-button" aria-label="Wishlist"><Heart size={19} /></Link>
          <Link href="/cart" className="bag-button" aria-label="Shopping bag"><ShoppingBag size={20} /><CartCount /></Link>
          <button type="button" className="icon-button theme-toggle" aria-label={mounted ? `Switch to ${darkMode ? "light" : "dark"} mode` : "Toggle color theme"} title={mounted ? `Switch to ${darkMode ? "light" : "dark"} mode` : "Toggle color theme"} onClick={() => setTheme(darkMode ? "light" : "dark")}>
            {darkMode ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
          <Link href="/shop" className="header-cta">Explore the shop <ArrowUpRight size={15} /></Link>
        </div>
      </div>
    </header>
  </>;
}
