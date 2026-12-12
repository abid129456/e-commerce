import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Headphones, Instagram, Leaf, PackageCheck, ShieldCheck, Sparkles, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const categories = [
  { name: "Tech & gadgets", note: "Smart picks for every day", image: "photo-1498049794561-7780e7231661", tone: "#e8f0ec" },
  { name: "Home & living", note: "Make yourself at home", image: "photo-1600210492486-724fe5c67fb0", tone: "#f4eee7" },
  { name: "Style & wear", note: "A little more you", image: "photo-1483985988355-763728e1935b", tone: "#f2e9e5" },
  { name: "Beauty & care", note: "Your everyday ritual", image: "photo-1608248543803-ba4f8c70ae0b", tone: "#eee9f1" },
];

const products = [
  { name: "Studio Wireless Headphones", category: "Tech & gadgets", image: "photo-1505740420928-5e560c06d30e", tag: "TECH EDIT", color: "#eee9e1" },
  { name: "Everyday Ceramic Set", category: "Home & living", image: "photo-1493106641515-6b5631de4bb9", tag: "HOME EDIT", color: "#e9e5de" },
  { name: "The Daily Carry Tote", category: "Style & wear", image: "photo-1590874103328-eac38a683ce7", tag: "STYLE EDIT", color: "#ece7dd" },
  { name: "Skin Reset Essentials", category: "Beauty & care", image: "photo-1601049541289-9b1b7bbbfe19", tag: "BEAUTY EDIT", color: "#eee8e4" },
];

function Photo({ id, className = "", priority = false }: { id: string; className?: string; priority?: boolean }) {
  return <Image src={`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`} alt="" fill sizes="(max-width: 720px) 100vw, 50vw" className={className} priority={priority} />;
}

function Brand() {
  return <a href="#home" aria-label="SmartShop home" className="brand"><span className="brand-mark"><Sparkles size={18} strokeWidth={1.8} /></span><span>smart<span className="brand-light">shop</span><small>SHOP SMART, LIVE BETTER.</small></span></a>;
}

function ProductCard({ item }: { item: typeof products[number] }) {
  return <article className="product-card"><Link className="product-image" href="/shop" style={{ backgroundColor: item.color }} aria-label={`Browse ${item.name} and more`}><Photo id={item.image} /><span className="product-tag">{item.tag}</span><span className="product-add" aria-hidden="true"><ArrowUpRight size={18} /></span></Link><div className="product-info"><div><span className="product-category">{item.category}</span><h3>{item.name}</h3></div></div><div className="product-price"><strong>Discover in shop</strong></div></article>;
}

export default function HomePage() {
  return <main id="home">
    <section className="container hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> A BETTER KIND OF EVERYDAY <span className="eyebrow-spark">✳</span></div><h1>Good things,<br />chosen <em>well.</em></h1><p>Thoughtful finds for the way you live. Discover everyday essentials that do a little more — and make life feel a little better.</p><div className="hero-buttons"><a href="#shop" className="button button-dark">Find your next favorite <ArrowRight size={16} /></a><a href="#categories" className="text-link">See what we&apos;re about <ArrowDown size={14} /></a></div><div className="hero-trust"><span className="trust-avatars"><i>S</i><i>S</i><i>S</i></span><span><strong>Thoughtful finds for everyday living</strong><small>Browse the live catalog for current products</small></span></div><span className="hero-deco deco-one">✳</span><span className="hero-deco deco-two">✳</span><span className="hero-vertical">GOOD TASTE, GOOD COMPANY — EST. 2024</span></div><div className="hero-visual"><div className="hero-photo"><Photo id="photo-1490481651871-ab68de25d43d" priority /><div className="hero-image-shade" /></div><div className="hero-side-label">THE THOUGHTFUL EDIT <span>NO. 08 — SPRING / SUMMER</span></div><div className="hero-note"><span className="note-icon"><Leaf size={16} /></span><span><strong>A little more intentional.</strong><small>Better picks. Better days.</small></span><ArrowUpRight size={15} /></div><span className="hero-sticker">MADE FOR<br />YOUR KIND<br />OF DAY <span>✳</span></span><div className="hero-image-index"><span>01</span><i /><span>04</span></div></div><div className="hero-bottom"><span>LESS BUT BETTER.</span><span>MADE TO FIND ITS WAY INTO YOUR EVERYDAY.</span><a href="#categories">SCROLL TO EXPLORE <ArrowDown size={12} /></a></div></section>
    <div className="marquee mx-auto max-w-6xl" aria-label="Thoughtfully picked, made to last"><div>THOUGHTFULLY PICKED <span>✳</span> MADE FOR REAL LIFE <span>✳</span> A LITTLE JOY, EVERY DAY <span>✳</span> GOOD THINGS, CHOSEN WELL <span>✳</span> THOUGHTFULLY PICKED <span>✳</span> MADE FOR REAL LIFE <span>✳</span></div></div>
    <section className="container section categories-section" id="categories"><div className="section-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> A GOOD PLACE TO START</span><h2>A little something<br /><em>for every side of you.</em></h2></div><a href="#shop" className="circle-link" aria-label="Explore all categories"><ArrowUpRight size={22} /></a></div><div className="category-grid">{categories.map((category, index) => <a className="category-card" href="#shop" key={category.name} style={{ backgroundColor: category.tone }}><Photo id={category.image} /><span className="category-count">0{index + 1} / 04</span><span className="category-arrow"><ArrowUpRight size={17} /></span><span className="category-caption"><small>{category.note}</small><strong>{category.name}</strong></span></a>)}</div></section>
    <section className="container section product-section" id="shop"><div className="section-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> A FEW GOOD THINGS</span><h2>Good taste looks<br /><em>good on you.</em></h2></div><div className="heading-right"><span>A visual edit for inspiration. Browse the live<br />catalog for current products and prices.</span><Link href="/shop" className="text-link">Shop everything <ArrowRight size={15} /></Link></div></div><div className="product-grid">{products.map((product) => <ProductCard item={product} key={product.name} />)}</div><a className="all-products" href="#trending">THAT&apos;S JUST THE BEGINNING <ArrowRight size={14} /></a></section>
    <section className="manifesto mx-auto max-w-6xl" id="journal"><div className="manifesto-photo"><Photo id="photo-1441986300917-64674bd600d8" /><span>GOOD THINGS<br />TAKE A LITTLE<br /><em>THOUGHT.</em></span></div><div className="manifesto-copy"><span className="eyebrow"><span className="eyebrow-line" /> A NOTE FROM US</span><span className="manifesto-mark">“</span><h2>Less scrolling.<br />More <em>finding.</em></h2><p>We started SmartShop with one small belief: shopping should feel as good as the things you bring home. So we take the time to find the thoughtful stuff — the useful, the lovely, the “where has this been all my life?”</p><p>Then we put it all in one place, so you can spend less time searching and more time enjoying what you find.</p><a href="#offers" className="button button-outline">Get to know us <ArrowUpRight size={15} /></a><span className="manifesto-sign">THE SMARTSHOP TEAM <span>↗</span></span></div></section>
    <section className="container section bestseller-section" id="trending"><div className="section-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> WORD GETS AROUND</span><h2>The <em>ones you love.</em></h2></div><div className="heading-right"><span>The picks that keep finding their way<br />into your cart. We get it.</span><div className="slider-buttons"><Link href="/shop" aria-label="Browse previous picks"><ArrowLeft size={16} /></Link><Link href="/shop" aria-label="Browse more picks"><ArrowRight size={16} /></Link></div></div></div><div className="product-grid">{products.slice().reverse().map((product) => <ProductCard item={product} key={`best-${product.name}`} />)}</div></section>


    <section className="offer-strip mx-auto max-w-6xl" id="offers"><div className="offer-orbit">S S</div><div><span>GOOD THINGS, READY TO DISCOVER.</span><h2>Find your next<br /><em>everyday favorite.</em></h2><p>Explore the current catalog and see availability at checkout.</p><Link href="/shop" className="button button-light">Explore the shop <ArrowUpRight size={15} /></Link><small>LIVE PRODUCTS AND PRICES IN THE SHOP</small></div><div className="offer-photo"><Photo id="photo-1490481651871-ab68de25d43d" /></div><span className="offer-stamp">GOOD<br />THINGS<br />INSIDE</span></section>



    {/* <section className="offer-strip" id="offers">


      <div className="offer-orbit">S S</div>


      <div className="offer-content">
        <span>GOOD THINGS, READY TO DISCOVER.</span>

        <h2>
          Find your next
          <br />
          <em>everyday favorite.</em>
        </h2>

        <p>
          Explore the current catalog and see availability at checkout.
        </p>

        <Link href="/shop" className="button button-light">
          Explore the shop
          <ArrowUpRight size={15} />
        </Link>

        <small>LIVE PRODUCTS AND PRICES IN THE SHOP</small>
      </div>


      <div className="offer-photo">
        <Photo id="photo-1490481651871-ab68de25d43d" />
      </div>


      <span className="offer-stamp">
        GOOD
        <br />
        THINGS
        <br />
        INSIDE
      </span>

    </section> */}




    <section className="container section values-section"><span className="eyebrow"><span className="eyebrow-line" /> THE LITTLE THINGS THAT MAKE A DIFFERENCE</span><div className="values-grid"><div><Truck size={20} /><h3>On its way, on us.</h3><p>Delivery charges are configured for Dhaka and outside Dhaka, and shown at checkout.</p></div><div><ShieldCheck size={20} /><h3>Clear order details.</h3><p>Review prices, delivery charges and payment details before placing an order.</p></div><div><PackageCheck size={20} /><h3>Packed with a little extra.</h3><p>Considered packaging, kind to your doorstep and beyond.</p></div><div><Headphones size={20} /><h3>Humans who are happy to help.</h3><p>Real people, thoughtful answers, here whenever you need us.</p></div></div></section>

    {/* <section className="newsletter mx-auto max-w-6xl "><div className="newsletter-content"><span className="eyebrow"><span className="eyebrow-line" /> A GOOD EMAIL, EVERY NOW AND THEN</span><h2>A little good<br /><em>in your inbox.</em></h2><p>New finds, small joys, first dibs. The kind of email you actually look forward to.</p><p className="newsletter-coming-soon">Newsletter sign-ups are coming soon. Explore the shop for current finds.</p><Link className="text-link" href="/shop">Browse the catalog <ArrowRight size={15} /></Link><small>NO NOISE, NO NONSENSE. UNSUBSCRIBE WHENEVER.</small></div><div className="newsletter-visual"><div className="newsletter-photo "><Photo id="photo-1524504388940-b1c1722653e1" /></div><span className="newsletter-note">A NOTE FROM US,<br />JUST WHEN IT MATTERS. <span>♥</span></span><span className="newsletter-circle">LESS BUT<br />BETTER<br /><i>✳</i></span></div></section> */}





    <section className="why-shop mx-auto max-w-7xl">
      <div className="why-shop-heading">
        <span className="eyebrow">
          THE SMARTSHOP DIFFERENCE
        </span>

        <h2>
          A better way to
          <br />
          <em>find good things.</em>
        </h2>

        <p className="why-shop-intro">
          Thoughtful choices, simple shopping and a better
          experience every time you visit.
        </p>
      </div>

      <div className="why-shop-grid">
        <div className="why-shop-card">
          <span className="why-shop-number">01</span>

          <div className="why-shop-icon">✳</div>

          <h3>Thoughtfully Selected</h3>

          <p>
            Every product is chosen with care, focusing on
            quality, usefulness and everyday value.
          </p>
        </div>

        <div className="why-shop-card">
          <span className="why-shop-number">02</span>

          <div className="why-shop-icon">✧</div>

          <h3>Shopping Made Simple</h3>

          <p>
            Discover your favorites with a clean, easy and
            enjoyable shopping experience.
          </p>
        </div>

        <div className="why-shop-card">
          <span className="why-shop-number">03</span>

          <div className="why-shop-icon">♡</div>

          <h3>Here When You Need Us</h3>

          <p>
            We{"'"}re here to make your shopping journey easier,
            from discovering products to placing your order.
          </p>
        </div>
      </div>

      <div >
        <Link className="shop-all-btn" href="/shop">
          <span>Shop all</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>










    <footer className="footer "><div className="container footer-main"><div className="footer-brand"><Brand /><p>Good things, chosen well.<br />A little better, every day.</p><a href="https://instagram.com" aria-label="Instagram"><Instagram size={17} /> <span>@smartshopgoodthings</span></a></div><div className="footer-links"><div><span>THE SHOP</span><Link href="/shop">Browse all products</Link><Link href="/wishlist">Wishlist</Link><Link href="/cart">Shopping bag</Link></div><div><span>YOUR ACCOUNT</span><Link href="/login">Sign in</Link><Link href="/register">Create account</Link><Link href="/orders">Order history</Link></div></div></div><div className="container footer-bottom"><span>SMARTSHOP. GOOD THINGS AHEAD.</span><span>MADE WITH A LITTLE EXTRA <span className="footer-heart">♥</span></span><span>BDT · BANGLADESH <ArrowUpRight size={11} /></span></div></footer>
    <div className="sr-only" aria-live="polite"><Check /> Welcome to SmartShop</div>
  </main>;
}
