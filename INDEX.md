# SmartShop project index

## Documentation

- [README.md](README.md) — setup, routes, environment, deployment and limitations
- [QUESTION.md](QUESTION.md) — external setup and remaining operational decisions
- [NOTES.md](NOTES.md) — architecture, audit findings and integration limits
- [INDEX.md](INDEX.md) — roadmap and verification record

## Roadmap

1. **Step 1 — Foundation and storefront:** completed.
2. **Step 2 — Authentication and admin:** implemented; user listing is read-only for role/status.
3. **Step 3 — Commerce foundation:** completed, including storefront cart/wishlist reconciliation.
4. **Step 4 — Orders and payments:** implemented; external provider behavior awaits credentialed end-to-end tests.
5. **Step 5 — Final production readiness and quality audit:** completed; external integration and deployment verification remain outstanding.

## Implemented areas

- Customer registration/login/logout, credentials auth, role/status checks and protected administration.
- Database catalog, search/category filtering, sorting/pagination, product variants and product metadata.
- Guest and account carts/wishlists, migration, option selection and server-side price/stock checks.
- Address management, coupon validation, COD orders, SSLCommerz verification/callback handling, order history and admin fulfillment.
- Configurable shipping, email hooks, sitemap/robots, loading/error states and security response headers.
- Security improvements: inactive variant sets cannot fall back to product stock, coupon previews include variant adjustments, and destructive address/order/admin actions ask for confirmation.

## Final audit verification

All commands below completed with exit code 0 on 2026-12-12:

- `npm run typecheck` — PASSED.
- `npm run lint` — PASSED.
- `npm run test:commerce` — PASSED (8 passed, 0 failed).
- `npm run build` — PASSED (33/33 static pages generated; sitemap and robots routes included).

The first build attempt hit a transient Next.js `/_not-found` app-entry invariant during page-data collection. A retry and the final complete four-command verification set passed. No database push, admin seed, external integration test, or deployment was performed.

## UI CSS repair (2026-12-12)

- Added the missing admin workspace selectors and root scroll behavior attribute; existing Tailwind v4/PostCSS and Next CSS configuration required no changes.
- Restarted the dev server after the production build. The generated CSS asset returned HTTP 200 with `text/css`; `/login` and `/register` returned HTTP 200 and were visually checked in desktop Edge.
- All four requested checks passed. Authenticated dashboard visual verification remains outstanding because the isolated browser was not signed in; see [QUESTION.md](QUESTION.md).
