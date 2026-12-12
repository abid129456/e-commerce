# SmartShop

SmartShop is a Next.js App Router storefront and commerce application using TypeScript, Auth.js Credentials, Prisma 6.19.3, and MongoDB. The codebase includes account/admin tools, catalog and variants, cart/wishlist, checkout, orders, COD, SSLCommerz callbacks, coupons, and email notification hooks.

## Local setup

Requirements: Node.js 20.9+, npm, and a MongoDB replica-set deployment (Atlas is suitable; local standalone MongoDB is not sufficient for transactions).

1. `npm ci`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` and a generated `AUTH_SECRET`.
3. Configure the remaining values described below. Keep `.env` private.
4. Run `npm run db:generate`.
5. Review the intended database and run `npm run db:push` to apply the Prisma MongoDB schema. This command changes the configured database; do not run it against an unintended environment.
6. Optionally create the initial administrator as documented in [NOTES.md](NOTES.md).
7. Run `npm run dev`.

## Application routes

- Storefront: `/`, `/shop`, `/products/[slug]`
- Customer: `/register`, `/login`, `/cart`, `/wishlist`, `/addresses`, `/checkout`, `/orders`
- Administration: `/admin/dashboard`, `/admin/products`, `/admin/categories`, `/admin/users`, `/admin/orders`, `/admin/coupons`

Guest cart and wishlist data live in browser localStorage and merge into the authenticated database records after login. Checkout requires an account and recalculates prices, coupons, shipping, and inventory on the server.

## Environment

See [.env.example](.env.example). Required for the core application: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`. Admin seed additionally needs `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Shipping charges use `SHIPPING_DHAKA_BDT` and `SHIPPING_OUTSIDE_DHAKA_BDT`.

SSLCommerz sandbox configuration uses `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD`; live mode additionally requires `SSLCOMMERZ_IS_LIVE=true`, `SSLCOMMERZ_LIVE_CONFIRM=YES`, and a public HTTPS `NEXT_PUBLIC_APP_URL`. Do not send credentials to client code.

Resend email delivery uses `RESEND_API_KEY` and a verified sender in `EMAIL_FROM`. `CLOUDINARY_*` placeholders and the installed Cloudinary package are not currently wired to an upload flow; products use stored image URLs. Do not treat Cloudinary as integrated.

## Verification

- `npm run typecheck`
- `npm run lint`
- `npm run test:commerce`
- `npm run build`

## Production deployment

Deploy to a Node.js-compatible host with persistent HTTPS and a transaction-capable MongoDB replica set. Set production environment variables in the host's secret manager, set `NEXT_PUBLIC_APP_URL` to the public HTTPS origin, apply the reviewed schema to the intended database, seed an administrator only with separately supplied credentials, then run `npm run build` and `npm run start` (or the host's supported Next.js adapter). Configure host/WAF rate limiting for login and registration routes; this app does not include a shared distributed rate limiter. Configure SSLCommerz callbacks to the public `/api/payments/sslcommerz/{success,fail,cancel,ipn}` endpoints and use sandbox credentials before any separately approved live setup. Verify the Resend sender domain. No deployment or live provider test is claimed.

## Known limitations

The homepage retains its visual product/category showcase, which is editorial placeholder content; real inventory and prices are on `/shop`. Newsletter signup is not implemented. Product image upload/Cloudinary integration is not implemented. Database, payment, mail, and cross-device cart flows require external configuration and manual end-to-end verification. See [NOTES.md](NOTES.md) for the audit findings and current verification record.

## Final audit verification (2026-12-12)

- `npm run typecheck`: PASSED (exit 0).
- `npm run lint`: PASSED (exit 0).
- `npm run test:commerce`: PASSED (8 passed, 0 failed).
- `npm run build`: PASSED (exit 0; generated 33/33 static pages).

The initial build attempt encountered a transient Next.js `/_not-found` app-entry invariant during page-data collection. A subsequent retry and the final complete verification run passed. No external database/provider calls or deployment were performed.

## UI styling verification (2026-12-12)

The root App Router layout imports `src/app/globals.css` once. Tailwind CSS v4 uses `@import "tailwindcss";` with `@tailwindcss/postcss`. Admin workspace styles live alongside storefront and auth styles in the global stylesheet. The protected dashboard route is `/admin/dashboard` (there is no `/admin` index route). The CSS asset returned HTTP 200 with `text/css` after restarting the dev server. Login and registration were visually checked in desktop Edge screenshots. Authenticated dashboard visual and mobile verification still require an already signed-in browser session.
"# e-commerce" 
