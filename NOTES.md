# SmartShop implementation and audit notes

## Architecture

- Next.js App Router, TypeScript strict mode, Tailwind CSS, React Hook Form, Zod, Sonner.
- Prisma 6.19.3 MongoDB schema uses ObjectId relations for users, catalog, variants, carts, wishlists, addresses, coupons, orders, and payments.
- Auth.js Credentials uses bcryptjs hashes and JWT sessions. Server authorization reloads account role/status; protected admin layouts/actions and customer APIs do not trust client role values.
- Catalog pages read active database records. Guest cart/wishlist use validated localStorage and server preview; account data persists in MongoDB and migrates after login. Product/variant price and stock are revalidated at checkout.
- Order creation and inventory reservation run in a MongoDB transaction. Coupon totals and stock are recalculated server-side. SSLCommerz success is provider-validated, BDT/amount/transaction checked, risk-held when needed, and idempotent. COD creates an actual order. Resend errors do not mutate order/payment state.
- `src/app/sitemap.ts` serves current active products/categories from MongoDB; `src/app/robots.ts` excludes private/customer routes. Public product metadata includes description, canonical URL and product fields. Admin/account pages are marked no-index.
- Security response headers include MIME sniffing protection, frame denial, strict referrer policy and a restrictive permissions policy.

## Environment and setup

Copy `.env.example` to `.env`, provide MongoDB replica-set URL and Auth.js secret, run `npm run db:generate`, review and apply schema with `npm run db:push`, then optionally seed an admin via `npm run db:seed` with `ADMIN_NAME`, `ADMIN_EMAIL`, and a 12+ character `ADMIN_PASSWORD`. Never commit real `.env` values. `.gitignore` excludes `.env` and `.env.*` while allowing `.env.example`; this workspace did not contain a `.git` directory, so ignore behavior was inspected from the file but not verified by Git status.

MongoDB multi-document transactions require a replica set. Production callback URLs require public HTTPS. SSLCommerz is sandbox by default; live mode has an explicit confirmation guard. Resend requires a verified sender. Cloudinary is not wired to product uploads; current product images are URL fields.

## Audit findings addressed

- Added shop search/category filtering, sorting and bounded pagination; product metadata, dynamic sitemap/robots, product/shop loading states and a safe global error page.
- Fixed coupon preview subtotal to include variant price adjustments.
- Tightened variant handling so inactive option sets cannot fall back to product stock; added variant selection on wishlist move-to-cart.
- Added security response headers and confirmation before admin product/category deletion.
- Removed homepage claims about unimplemented discounts, free-shipping thresholds, customer counts/reviews and returns; showcase remains editorial and routes to the live catalog. Replaced dead mobile/search/slider controls with functional shop links and removed the nonfunctional newsletter form.
- Added pure business-rule tests for stock, variants, roles and SSLCommerz validation matching, alongside delivery/coupon/order transition tests.
- Restored admin workspace presentation: the components use project-specific CSS classes whose rules were missing. Added responsive sidebar/navigation, dashboard cards/panels, filters, tables, forms, notices, and action controls. The root document now declares `data-scroll-behavior="smooth"`.

## UI styling investigation (2026-12-12)

- `src/app/layout.tsx` imports `src/app/globals.css` exactly once. Tailwind v4's `@import "tailwindcss";` and `postcss.config.mjs` plugin `@tailwindcss/postcss` are correct. `next.config.ts` has no CSS asset rewrite/exclusion, and the admin layout adds no competing stylesheet.
- The unstyled dashboard was caused by missing rules for its `admin-*`, `stat-*`, `recent-*`, table, and form classes. Most admin markup uses these project classes rather than Tailwind utilities. Responsive rules are now included in the root stylesheet.
- The historical `text/plain` CSS response could not be reproduced on the restarted dev server: `/_next/static/css/app/layout.css` returned HTTP 200 with `text/css; charset=UTF-8` and contained the admin selectors. The exact historical response cause cannot be established from the current output. A server was stopped before the production build and restarted afterward, avoiding concurrent `.next` writers.
- Desktop Edge screenshots confirmed styled login and registration pages. An isolated browser had no admin session; `/admin/dashboard` redirected to login, so dashboard visual confirmation remains pending an authenticated browser session. Responsive admin rules were checked in the compiled asset but not visually screenshot-verified.

## Known limitations

- No shared distributed login/registration rate limiter is included. Configure a proxy/WAF limit in production.
- Homepage product/category images and names are editorial placeholder content. Live product prices and availability come from `/shop`.
- Newsletter subscription and Cloudinary uploads are not implemented; their environment placeholders/dependency do not mean an integration is active.
- Database-backed pages, transactions, guest migration, SSLCommerz, Cloudinary, and Resend were not exercised against external services in this audit. No database push, seed, or production deployment was done.
- Admin users page currently provides searchable user/role/status visibility; user role/status editing is not implemented.

## Final audit verification (2026-12-12)

- `npm run typecheck`: PASSED (exit 0).
- `npm run lint`: PASSED (exit 0).
- `npm run test:commerce`: PASSED (8 passed, 0 failed).
- `npm run build`: PASSED (exit 0; generated 33/33 static pages including `/robots.txt` and `/sitemap.xml`).
- The first build attempt failed once with Next.js `Invariant: no direct app page entry found for /_not-found` while collecting page data. It was retried successfully, then all four commands were rerun and passed. The transient failure cause was not reproducible.
- The SSLCommerz callback checks follow the provider v4 validation guidance for transaction, amount/currency and risk fields: https://developer.sslcommerz.com/doc/v4/ . No live gateway request was made.
- No MongoDB `db:push`, seed, external integration test, or deployment was performed.
