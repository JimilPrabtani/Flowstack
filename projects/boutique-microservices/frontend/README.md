# Atelier — Minimal Clothing Store Template

A clean, white-and-black storefront any business can make its own. Built on the
existing React + TypeScript + MUI stack and talking to the same boutique
microservices APIs (products, auth, orders) as before — this is a redesign of
the frontend only.

## Make it yours (5 minutes)

| What | Where |
| --- | --- |
| Store name, tagline, announcements, offers, contact, nav, hero/category photos | `src/config/store.ts` — the single config file |
| Colours & type (white ground, near-black ink, warm-grey surface, Inter) | `src/theme.ts` |
| Sample catalogue (shown only when the API has no products yet) | `src/data/demoProducts.ts` — replace or delete the fallback in `src/services/productService.ts` before launch |
| Promo codes (demo: `WELCOME10`) | `storeConfig.promoCodes`, applied in bag/checkout via `src/utils/promo.ts` |
| Free-shipping threshold, shipping rates, tax rate | `storeConfig` in `store.ts` |

## Pages & features

- **Home** — split hero with slow-crossfading photography, shop-by-category tiles,
  featured rail with live category tabs and quick-add sizes, editorial split,
  buying-help rows, FAQ, newsletter signup (validates, stores locally, shows the
  welcome code).
- **Shop** (`/products`) — search, category / price / size / rating / in-stock /
  on-sale filters, six sort orders, grid/list toggle, URL-synced state
  (`?category=&q=&sort=&onSale=`), mobile filter drawer, clear-all empty state.
- **Product** (`/products/:id`) — gallery with thumbnails, colour swatches, size
  selector with size-guide dialog, quantity clamped to stock, low-stock warnings,
  wishlist, buy-now, details/shipping/reviews accordions, related products.
- **Bag** — slide-in cart drawer from the header (free-shipping progress bar),
  full bag page with promo codes, order summary and "complete the look".
  Cart lines are keyed by product + size + colour and persist in localStorage.
- **Checkout** — contact, full shipping address, delivery method (standard /
  express, price-aware), payment card fields with formatting and validation,
  live order summary. Places a real order through `orderService` and redirects
  to your orders with a confirmation. Card data is never sent to our API:
  connect Stripe/PayPal/your provider before taking live payments.
- **Account** — sign in (show/hide password, returns you to checkout after
  login), register (validation + password strength), profile with real order
  totals, orders page with downloadable HTML invoices and working re-order.
- **Wishlist** (`/wishlist`) — heart any product; persisted locally.
- **Search** — header overlay with live results and popular searches.
- **Help & About** — shipping/returns/sizing/FAQ/contact (working form with
  mailto fallback), terms & privacy summaries, brand story. Plus a proper 404.

## Running the full stack locally

From the repo root, double-click `start-local.bat`, or run
`.\scripts\start-local.ps1 -OpenBrowser`. It handles Docker, `.env` secrets
and the frontend build. After changing frontend code, rebuild the pages with
`.\scripts\start-local.ps1 -RebuildFrontend`. Details: `LOCAL-RUN.md` at the
repo root. Recent Docker fixes worth knowing about (Postgres uid 70, nginx
uid 101 with tmpfs modes, the `../../gitops` init path, and the gateway
`tsconfig` excluding `shared/db.ts`) are listed in the root README
troubleshooting table.

## Run it

```bash
npm install
npm start        # dev server on http://localhost:3000
npm run build    # production build in build/
```

Without the backend running, the shop previews with the sample catalogue so
the layout can be reviewed standalone; sign-in, checkout and order history
need the gateway (see `../docker-compose.yml` at the repo's boutique root).

## Before launch checklist

- [ ] Replace sample products/photos (Unsplash) with your catalogue and photos.
- [ ] Edit `store.ts`: name, contact email/phone/address, announcements, rates.
- [ ] Replace demo promo code(s) or wire discounts to your backend.
- [ ] Connect a real payment provider in `Checkout` (card fields are for layout/validation only).
- [ ] Update FAQ/help copy (shipping countries, repair policy, store address).
- [ ] Newsletter/contact forms currently save in the browser — point them at your email service.
