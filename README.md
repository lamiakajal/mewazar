<div align="center">

<img src="docs/readme-assets/banner.png" alt="Mewazar: honey, nuts and dry fruits. Logo, wordmark and a honeycomb of product photos." width="100%" />

# Mewazar

**A full-stack online store for raw honey, nuts, dry fruits, spices, tea and gift boxes, with an admin panel the shop owner can run without touching code.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/license-proprietary-lightgrey)

<img src="docs/readme-assets/home-light.webp" alt="Mewazar home page in light mode: hero with honeycomb product photos" width="49%" />
<img src="docs/readme-assets/home-dark.webp" alt="Mewazar home page in dark mode: deep aubergine background with warm off-white text" width="49%" />

</div>

## Contents
[Overview](#overview) · [Features](#features) · [Gallery](#gallery) · [Tech stack](#tech-stack) · [Architecture](#architecture) · [Getting started](#getting-started) · [Environment variables](#environment-variables) · [Scripts and checks](#scripts-and-checks) · [Project structure](#project-structure) · [Admin panel](#admin-panel) · [Security and privacy](#security-and-privacy) · [Deployment](#deployment) · [Contributing](#contributing)

## Overview
Mewazar is built for a Pakistani food business. Customers browse by category, pick a pack size, pay by Cash on Delivery,
bank transfer or wallet, and track their parcel. The owner manages products, stock, orders, coupons, reviews, couriers,
categories and page text from a built-in admin panel.

The storefront uses server components with a one-minute cache, is responsive from small phones to desktops, ships a
light and a dark theme, and works in English and Urdu (right-to-left).

> Phone and email values shown in the demo data are placeholders. Replace them in **Admin → Settings** before going live.

## Features

**Storefront**
- Categories and a starter catalog of 50 products; owners can add their own
- Product pages with gallery, pack sizes, sale prices, stock status and customer reviews
- Star ratings and review counts are calculated from approved reviews only; products with no reviews say "No reviews yet"
- Cart drawer with free-delivery progress, wishlist, filters, sorting, and search suggestions with photo, category and price
- Mobile sticky "Add to Cart" bar that appears once the main buttons scroll out of view
- Checkout with Cash on Delivery, bank transfer, wallets, coupons and reward coins; public order tracking
- Hero honeycomb that rotates real catalog photos one tile at a time, with pause/play, pause on hover or focus, and `prefers-reduced-motion` support
- `/cart` opens the basket drawer instead of returning a 404

**Look and language**
- Light theme and a redesigned dark theme (aubergine surfaces, warm off-white text, gold accents) with contrast-checked token pairs
- English (default) and Urdu with an automatic `lang`/`dir` switch and a remembered choice; fixed storefront text (navigation, cart, checkout, forms, messages, footer) is translated, layouts mirror for right-to-left, and owner-written content (product text, policies, settings) shows as entered. Product name and description can be entered in Urdu from the admin

**Mewazar Concierge, the shopping assistant (optional)**
- Chat widget backed by Google Gemini, called only from the server at `POST /api/v1/assistant/chat`
- Quick-reply question chips, a reset button, a typing indicator, and inline product cards (photo, price, stock, View Product, Add to Cart). Cards are built from real catalog records only; a product the model invents is dropped
- Answers are grounded in the live catalog, delivery fee and thresholds, FAQ and owner-written delivery and returns policies
- It cannot place orders, take payments or change accounts, and messages that look like card numbers, OTPs or passwords are never sent to Gemini
- When Gemini is unavailable, over quota or not configured, it says so and lists matching catalog items instead of inventing an answer
- Conversations are kept in the browser tab only; nothing is stored on the server

**Online payments (optional)**
- Cash on Delivery and the manual wallet/bank methods work as before. Stripe (cards) and SSLCommerz can be added: each appears at checkout only when its keys are set on the server and the owner switches it on in Admin, Settings
- Amounts always come from the order in the database. A payment counts only after Stripe's signed webhook, or SSLCommerz's own validation, matches the order; duplicates are ignored
- Check with each provider that your business and currency are supported (see [SETUP-GUIDE.md](SETUP-GUIDE.md))

**Photos**
- Admin uploads go straight to Cloudinary with a one-time server signature when configured (WebP/AVIF delivery); customer review photos and avatars are checked by the server and then stored there too. Without Cloudinary everything is stored in the database as before

**Demo accounts (off by default, for a separate demo site)**
- Optional Demo Buyer, Demo Seller and Demo Admin logins on `/login`. They are read-only, enforced on the server in `src/proxy.ts`. Never enable them on a site with real customer data

**Admin panel (`/admin`)**

| Area | What the owner can do |
| --- | --- |
| Dashboard | Orders today, payments to verify, revenue, low stock, reviews and messages waiting |
| Products | Searchable list with category and stock/status filters; add, edit, hide; pack sizes, prices, sale price, stock; upload photos or paste links, reorder them and write alt text; optional Urdu name and description; optional SEO title and description. Products that appear in orders or reviews cannot be deleted, only hidden |
| Orders | Move through stages, verify or refund payments, courier and tracking ID, notes, invoice, WhatsApp message |
| Categories, Customers, Reviews, Messages | Manage categories, reward coins, moderate reviews, read the contact inbox |
| Staff and Activity | Moderators with per-person permissions; see who changed what |
| Content and Settings | Shop name, logo, page text, FAQ, policies, delivery, payments, coupons, couriers, reward rules |

## Gallery
Captured from the running app with the starter demo catalog. No real orders, customers or credentials appear.

<p align="center">
  <img src="docs/readme-assets/hero-slideshow.gif" alt="Hero honeycomb: product photo tiles change one at a time" width="340" /><br/>
  <sub>Hero slideshow: tiles change one at a time using real catalog photos.</sub>
</p>

| Shop (light) | Product (light) | Product (dark) |
| --- | --- | --- |
| <img src="docs/readme-assets/shop-light.webp" alt="Shop page in light mode" /> | <img src="docs/readme-assets/product-light.webp" alt="Product page in light mode with pack sizes and Add to Cart" /> | <img src="docs/readme-assets/product-dark.webp" alt="Product page in dark mode" /> |

| Contact (dark) | Urdu, right-to-left |
| --- | --- |
| <img src="docs/readme-assets/contact-dark.webp" alt="Contact page in dark mode with a readable WhatsApp card" /> | <img src="docs/readme-assets/home-urdu-rtl.webp" alt="Home page in Urdu with the layout mirrored right to left" /> |

| Mobile home | Sticky Add to Cart | Cart drawer | Checkout | Contact |
| --- | --- | --- | --- | --- |
| <img src="docs/readme-assets/mobile-home-light.webp" alt="Home page on a phone, light mode" /> | <img src="docs/readme-assets/mobile-product-sticky-dark.webp" alt="Phone product page with a sticky Add to Cart bar, dark mode" /> | <img src="docs/readme-assets/mobile-cart-drawer-dark.webp" alt="Cart drawer on a phone with one item" /> | <img src="docs/readme-assets/mobile-checkout-dark.webp" alt="Checkout form on a phone" /> | <img src="docs/readme-assets/mobile-contact-dark.webp" alt="Contact page on a phone in dark mode" /> |

## Tech stack
| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, server components, route handlers), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 with design tokens, light and dark themes |
| Database | MongoDB with Mongoose |
| Auth | NextAuth (Google, GitHub, credentials), bcrypt |
| AI assistant | Google Gemini REST API (server-side, optional) |
| Photos | Cloudinary (optional, signed direct uploads) |
| Payments | Stripe Checkout and SSLCommerz (optional), plus manual methods |
| Email | Resend HTTP API |
| Rate limiting | In-memory, or Upstash Redis when configured |
| Hosting | Vercel (any Node 20+ host works) |

## Architecture
One repository, with clear boundaries inside it: UI in `src/components`, server-only logic in `src/lib` and `src/models`, and HTTP
endpoints in `src/app/api`. Prices, stock, shipping, discounts and payment status are always validated on the server.

```mermaid
flowchart LR
  W[Browser<br/>storefront + admin] --> S[Next.js server<br/>components + /api]
  M[Future mobile app] -.-> S
  S --> D[(MongoDB)]
  S --> G[Gemini API<br/>key stays on the server]
  S --> E[Resend email]
  S -.-> R[(Upstash Redis)]
```

New endpoints live under a versioned path (`/api/v1/...`) so a future mobile app can call the same backend as the website.
More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Getting started
Requires **Node.js 20.9+**.

```bash
git clone https://github.com/lamiakajal/mewazar.git
cd mewazar
npm install
cp .env.example .env.local     # then fill in the values
npm run dev                    # http://localhost:3000
```

Without `MONGODB_URI` the storefront runs on the built-in starter catalog, which is enough to explore the shop.
The full walkthrough (MongoDB Atlas, Google sign-in, Resend, first-time admin setup) is in [SETUP-GUIDE.md](SETUP-GUIDE.md),
and the owner's manual is in [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md). New to the code? Start with [PROJECT-GUIDE.md](PROJECT-GUIDE.md).

## Environment variables
Names only. Never commit values; set them in `.env.local` locally and in your host's settings in production.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | yes | NextAuth secret and site URL |
| `NEXT_PUBLIC_SITE_URL` | yes | Public URL for SEO and email links |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | yes | Google sign-in (admin login) |
| `ADMIN_EMAILS` | yes | Comma-separated admin emails |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | no | GitHub sign-in |
| `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | no | Order, reset and confirmation emails |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | no | Shared rate limiting across server instances |
| `GEMINI_API_KEY` | no | Enables the shopping assistant. Server-side only, never `NEXT_PUBLIC_` |
| `GEMINI_MODEL` | no | Gemini model name; defaults to `gemini-3.5-flash-lite`. Confirm your key can use it on the free tier |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | no | Cloudinary photo uploads (secret stays on the server) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | no | Stripe payments (the publishable key is not used by hosted Checkout) |
| `SSLCZ_STORE_ID`, `SSLCZ_STORE_PASSWORD`, `SSLCZ_IS_LIVE`, `SSLCZ_CURRENCY` | no | SSLCommerz payments (sandbox unless `SSLCZ_IS_LIVE=true`) |
| `ENABLE_DEMO_ACCOUNTS` | no | `true` switches on the demo logins, for a separate demo site only |

## Scripts and checks
| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build (the app loads Google Fonts, so it needs internet access) |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check the project |

The project has no automated test suite yet; changes are checked with lint, type-check and manual browser testing.

## Project structure
```
src/
  app/          storefront pages, /admin, /api route handlers (/api/v1 for versioned endpoints)
  components/   ui, home, product, cart, checkout, orders, admin, common
  context/      cart, wishlist and settings providers
  data/         brand defaults, starter categories and products
  i18n/         locales, message dictionaries, useLocale hook
  lib/          pricing, settings, catalog, assistant (Gemini), rewards, email, tracking
  models/       Mongoose models
docs/           architecture, admin guide, guides, readme-assets
```

## Admin panel
After the first deploy, sign in with an admin account, open **/admin/products** and import the starter catalog, then fill in
**Settings** and **Content**. Admin API routes check the signed-in user's role on the server; see [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md).

## Security and privacy
- Server-side pricing, stock, coupon and coin checks; atomic updates; hashed passwords and tokens; role checks on every admin request; validated uploads; rate limiting; secure headers. See [SECURITY.md](SECURITY.md).
- Secrets (database, auth, email, Gemini) are read from environment variables on the server only.
- The assistant sends the visitor's chat messages and store data to Google's Gemini API to produce answers. Mewazar does not store the conversation. Check Google's current terms for the tier you use and mention it in your privacy policy.

## Deployment
Work on a feature branch, open a pull request, review it, then merge to `main`. Import the repository in Vercel, add the
environment variables above, and set `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` to the live domain. Step-by-step: [SETUP-GUIDE.md](SETUP-GUIDE.md).

## Not included
- A ready-made card or wallet gateway adapter (needs merchant credentials; the payment layer is ready)
- Automatic WhatsApp messages (needs the WhatsApp Business API; the admin has one-click prefilled messages)
- A mobile app (the versioned API is designed so one can reuse the same backend later)

## Contributing
Branch from `main`, use Conventional Commits, keep each pull request focused, and describe scope, testing and any new
configuration in the PR. Nothing is merged or deployed without review. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
Proprietary, all rights reserved. See [LICENSE](LICENSE).

---
Built by **Lamia Kajal**, full-stack developer. [github.com/lamiakajal](https://github.com/lamiakajal)
