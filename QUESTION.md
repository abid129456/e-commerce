# SmartShop questions and operational decisions

## Required configuration

- Supply a transaction-capable MongoDB replica-set `DATABASE_URL` and strong generated `AUTH_SECRET`/`AUTH_URL` values.
- Set `NEXT_PUBLIC_APP_URL` to the deployed HTTPS origin for canonical metadata and SSLCommerz callbacks.
- Set Dhaka and outside-Dhaka rates using `SHIPPING_DHAKA_BDT` and `SHIPPING_OUTSIDE_DHAKA_BDT`.
- Configure SSLCommerz sandbox credentials before testing online payments. Live mode requires both `SSLCOMMERZ_IS_LIVE=true` and `SSLCOMMERZ_LIVE_CONFIRM=YES`.
- Configure a verified Resend sender (`RESEND_API_KEY`, `EMAIL_FROM`) before expecting email delivery.
- Admin seed requires `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique strong `ADMIN_PASSWORD`.

## Product and business decisions

- Guest cart and wishlist persistence is browser/device local until successful login migration; authenticated persistence is in MongoDB.
- Product options are configured in the admin product editor, one per line: `label | value | price adjustment | stock | SKU`. Products without variants use product-level stock.
- Homepage product imagery/names remain a visual showcase only. Current catalog, stock, and pricing are served from `/shop` and `/products/[slug]`.
- Newsletter signup and Cloudinary image upload are not implemented. The Cloudinary variables remain reserved placeholders only.
- Configure distributed rate limiting at the deployment proxy/WAF for authentication and registration routes.
- Risk-level SSLCommerz transactions remain unpaid for manual review; define an operational review and customer-contact process before launch.

## Verification still needed

Run the application against the intended MongoDB replica set and exercise registration/login, guest migration, admin permissions, checkout, COD, coupon redemption, and ownership boundaries in a browser. Visually verify the authenticated `/admin/dashboard` at desktop and mobile widths; the isolated browser used for the CSS fix had no signed-in admin session. Run sandbox callbacks with valid SSLCommerz credentials, and verify Resend delivery with a real verified sender. No database push, seed, deployment, or live payment was performed in the code audit.
