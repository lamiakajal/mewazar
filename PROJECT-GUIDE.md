# Mewazar: project guide (read this first)

> **বাংলায় সংক্ষেপে:** এই ফাইলে Mewazar ওয়েবসাইটের সবকিছু আছে: কী কী প্রযুক্তি ও ভাষা ব্যবহার হয়েছে, ফোল্ডার কোথায় কী,
> কোন পেজ ও API আছে, ডাটাবেসে কী কী জমা হয়, মালিক অ্যাডমিন থেকে কী বদলাতে পারে, আর ভবিষ্যতে কিছু যোগ করতে হলে কোথায় কী করতে হবে।
> নতুন কোনো Claude (বা অন্য AI/ডেভেলপার) চ্যাটে কাজ দেওয়ার আগে এই ফাইলটা পেস্ট বা আপলোড করলে সে প্রজেক্টটা বুঝে কাজ করতে পারবে।
> শেষে ([Section 15](#15-prompt-for-a-future-ai-chat)) একটা তৈরি প্রম্পটও আছে।

Everything below is written in English so that any developer or AI assistant can use it.

---

## 1. What this project is
**Mewazar** is a full-stack online store for raw honey, nuts, dry fruits, dates, spices, tea, ghee, spreads and gift boxes,
built for a Pakistani food business. Customers browse, add to a basket, pay by Cash on Delivery (or send money to the
shop's wallet/bank account and enter the transaction ID), track parcels and earn reward coins. The **owner runs the shop from
a built-in admin panel without writing code**.

- Repository: `github.com/lamiakajal/mewazar` (private, proprietary licence)
- Author: Lamia Kajal (full-stack developer)
- Current version: see `CHANGELOG.md` (1.2.0 at the time of writing)
- Currency: PKR (Rs.). Default language: English, with a few Urdu testimonials.

## 2. Technology and languages used

| Area | What | Notes |
| --- | --- | --- |
| Language | **TypeScript** (`.ts`, `.tsx`) | Strict mode. All app code. |
| UI library | **React 19** | Server Components by default, Client Components only when needed (`"use client"`). |
| Framework | **Next.js 16** (App Router, Turbopack) | Pages, API route handlers, metadata, sitemap, image optimisation. |
| Styling | **Tailwind CSS v4** + plain **CSS** (`src/app/globals.css`) | Design tokens (colours, fonts, shadows) and keyframe animations live in `globals.css`. |
| Database | **MongoDB** (Atlas) with **Mongoose 9** | Models in `src/models`. Uploaded photos are stored in MongoDB too. |
| Auth | **NextAuth v4** | Google (default), Facebook and GitHub (optional), email + password (bcrypt). |
| Email | **Resend** HTTP API | Called with `fetch` in `src/lib/email.ts`; no extra package. |
| Rate limiting | In memory, or **Upstash Redis** when configured | `src/lib/rate-limit.ts`. |
| Icons | `lucide-react` | |
| Artwork | **SVG** (hand-drawn) and **WebP** photos | Product photos in `public/products`, illustrations in `ProductArt.tsx`, design sources in `design/`. |
| Fonts | Bricolage Grotesque (headings), Hanken Grotesk (body), Noto Naskh Arabic (Urdu) | Loaded with `next/font/google`. |
| Tooling | ESLint 9, PostCSS, **GitHub Actions** (build on every push) | `.github/workflows/ci.yml`. |
| Hosting | **Vercel** (any Node 20.9+ host works) | |
| Git | Conventional Commits, feature branches merged with `--no-ff` | See section 13. |

Runtime requirement: **Node.js 20.9 or newer**.

## 3. Run it
```bash
npm install
cp .env.example .env.local     # then fill in the values (section 10)
npm run dev                    # http://localhost:3000
npm run build                  # production build (also what CI runs)
npm start
npm run lint
```
First-time setup (database, Google login, admin email, email sending, deploy) is in `SETUP-GUIDE.md`.
After the first deploy: sign in with an admin Google account, open **/admin/products**, press **Import starter catalog**,
then press **Apply starter photos**, then fill in **Settings**, **Content** and **Categories**.

## 4. Folder structure
```
src/
  app/                 Routes. Each folder = URL. page.tsx = page, route.ts = API endpoint.
    admin/             Admin panel pages (products, orders, categories, customers, reviews, messages, content, settings, staff, activity)
    api/               Server endpoints (see section 6)
    account/           Customer account page (the basket is a drawer, not a page)
    layout.tsx         Root layout: fonts, providers, navbar, footer, structured data
    globals.css        Theme tokens + animations
    sitemap.ts robots.ts opengraph-image.png twitter-image.png icon.svg
  components/
    account/           My account forms (profile, address book, password)
    admin/             Admin tools (ProductEditor, OrdersManager, SettingsEditor, StaffManager, ...)
    cart/ checkout/ orders/ product/ shop/ wishlist/ contact/
    common/            Navbar, Footer, WhatsAppButton, RichText, ContentPage, StructuredData, auth helpers
    home/              Hero, categories, featured products, promo banner, reviews, how it works
    ui/                Small building blocks (Logo, ProductArt, ProductImage, AutoCarousel, GiftBoxOpening, Loader, ...)
  context/             Client state: Cart, Wishlist, Settings (read-only copy of owner settings), Toast
  data/                Defaults and the starter catalogue (brand.ts, categories.ts, products.ts, storeConfig.ts, sample-reviews.ts)
  lib/                 Server and shared logic (pricing, settings, catalog, rewards, email, auth, payments, ...)
  models/              Mongoose models (collections)
public/products/       Product photos (WebP, named after the product slug)
design/                Source artwork (SVG)
docs/                  ADMIN-GUIDE (for the shop owner), ARCHITECTURE, PAYMENT-GATEWAY-GUIDE, PRODUCT-PHOTOS, SEO-GUIDE
.github/               CI workflow, issue and pull request templates
```
## 5. How the main ideas work

**Server first.** Pages are Server Components that read MongoDB (or the built-in starter data when the database is empty)
and are cached for 60 seconds (`export const revalidate = 60`). Saving in the admin panel refreshes the cache straight away.

**The browser is never trusted.** Checkout sends product ids, pack sizes, quantities, a coupon code and a coin amount.
`POST /api/orders` rebuilds prices, discounts, delivery fee, stock and coins from the database (`src/lib/pricing.ts`).

**Owner settings live in the database.** One `settings` document holds: contact, shipping, announcement, sale banner,
payment methods, coupons, couriers, rewards, order switches, inventory, social links, categories, brand (name, logo),
home page text, FAQ and the text of the About and policy pages. Defaults are in `src/lib/settings-defaults.ts`; the
public copy is passed to client components through `SettingsContext`. Each admin section is saved with `$set`, so saving
one page never overwrites another.

**Stock** is reserved with an atomic conditional update when an order is placed and returned when it is cancelled.

**Reward coins:** earned when an order is delivered, spent atomically at checkout, reversed on cancellation; every change
is written to `CoinTransaction`.

**Staff and permissions.** `ADMIN_EMAILS` lists the owners. The owner can add **moderators** under Admin > Staff and tick what
each may do (`src/lib/permissions.ts`: orders, products, reviews, messages, customers, categories, content). Settings,
Staff and Activity are owner-only. Access is re-checked in the database on every admin request (`src/lib/admin.ts`), staff must
sign in with Google or GitHub (never a password or Facebook), and every important admin action is written to `AuditLog`.

**Images.** Uploaded photos (products, reviews, profile photos) are stored in MongoDB (`ImageAsset`) and served from
`/api/images/<id>`; the file type is checked by its bytes (`src/lib/image-validate.ts`). Product images may also be a local path
(`/products/slug.webp`), an `https://` link, or `art:<category>:<motif>` (a built-in SVG illustration drawn by `ProductArt.tsx`).

**Theme.** Light mode is the default for everyone; dark mode is used only if the visitor switches it on (saved in
`localStorage` as `mewazar-theme`). Colours are tokens in `globals.css` (plum `brand-*`, honey `gold-*`, leaf `leaf-*`, neutral
`stone-*`); the stone/gold/leaf scales are inverted under `.dark`. For text on bands that are always dark (top bar, marquee,
footer, promo) use the fixed `glow-*` tokens, which do not flip.

**Online payments.** Today payments are manual (Cash on Delivery, or send money and enter the transaction ID, which the owner
verifies). A provider-agnostic layer is ready (`src/lib/payments`): add one adapter file for a gateway and register it. See
`docs/PAYMENT-GATEWAY-GUIDE.md`.

## 6. Pages and endpoints

**Storefront pages:** `/` home, `/shop`, `/product/[slug]`, `/wishlist`, `/checkout`, `/order-confirmed`, `/track`,
`/orders`, `/rewards`, `/account`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`, `/about`, `/contact`,
`/policy` (FAQ), `/delivery-policy`, `/return-policy`, `/privacy-policy`, `/terms`.

**Admin pages:** `/admin` (dashboard), `/admin/orders` (+ printable invoice), `/admin/products` (+ new, edit),
`/admin/categories`, `/admin/customers`, `/admin/reviews`, `/admin/messages`, `/admin/content`, `/admin/settings`,
`/admin/staff`, `/admin/activity`.

**API routes (`src/app/api`):** `auth/*` (NextAuth, register, forgot, reset, verify, resend-verification), `orders`
(create/list), `orders/cancel`, `vouchers/validate`, `track`, `rewards`, `reviews`, `reviews/upload`, `contact`, `search`,
`images/[id]`, `account`, `account/avatar`, `account/password`, `payments/callback/[gateway]`, `payments/webhook/[gateway]`,
and under `admin/*`: `products`, `orders`, `customers`, `reviews`, `messages`, `categories`, `content`, `settings`, `staff`,
`upload`, `seed`.

## 7. Database (MongoDB collections)

| Model | What it stores |
| --- | --- |
| `Product` | `id`, slug, name, category, description, `images[]`, `variants[]` (weight, price, optional old price, stock), flags (`isFeatured`, `isNewArrival`, `isHidden`), rating. Note: the field is `isNewArrival` because `isNew` is reserved by Mongoose. |
| `Order` | order number, items, shipping address, payment method (`cod`, `jazzcash`, `easypaisa`, `sadapay`, `meezan`), `paymentStatus` (pending, verified, failed, refunded), `orderStatus` (placed, processing, dispatched, delivered, cancelled), courier, tracking id, coins used/earned, cancel request, refund block, admin note, guest flag |
| `User` | name, email, role (`customer`, `moderator`, `admin`), permissions, password hash (email sign-up only), provider, phone, gender, date of birth, saved addresses, photo, coin balance, verification and reset token hashes |
| `Review` | product, name, city, rating, comment, photos, status (pending, approved), verified buyer |
| `ContactMessage` | messages from the Contact page |
| `ImageAsset` | uploaded photo bytes |
| `CoinTransaction` | ledger of reward coin changes |
| `Settings` | the single owner settings document (key `main`) |
| `AuditLog` | who changed what in the admin panel |

## 8. What the owner can change without code (Admin)
Products and stock, sale prices, photos, categories (names, colours, cover photos, order), orders and refunds, couriers and
tracking links, coupons, payment account numbers, delivery fee and free-delivery limit, pausing orders, announcement bar,
home offer banner, reward rules, reviews (approve or delete), messages, customers and coins, shop name and logo, home page text,
FAQ, About page and policy text, moderators, and the testimonial switch (sample testimonials on or off).
Step-by-step instructions for the owner are in `docs/ADMIN-GUIDE.md`.

**Only a developer can change:** colours and fonts (`globals.css`, `layout.tsx`), layout of pages, new features, email wording
(`src/lib/email.ts`), the starter catalogue (`src/data/products.ts`), payment gateway adapters.

## 9. Feature list (by area)
- **Storefront:** categories, shop filters and sorting, product pages with gallery, pack sizes, sale price, stock warnings, reviews with photos and a rating summary, wishlist, cart drawer with free-delivery progress, live search, first-visit loader, marquee, honeycomb hero with product photos, endless carousels, animated opening gift box, light/dark mode, 404 and error pages.
- **Orders:** guest or signed-in checkout, coupons, reward coins, mandatory transaction ID for manual wallet/bank payments, public tracking by order number + phone, customer cancellation (instant while placed, request while processing), refund tracking, printable invoice.
- **Customer account:** profile photo, name, phone, gender, date of birth, up to five saved addresses (checkout prefill), password change, order history, coins. Email is shown read-only on purpose (it is the sign-in identity).
- **Sign-in:** Google (default), optional Facebook and GitHub, email and password with email confirmation and password reset. Phone or WhatsApp code login is not included (needs an SMS/WhatsApp provider).
- **Notifications:** branded toasts for cart, wishlist, sign in/out, coupons, reviews, account changes; emails for orders, status changes, cancellations, contact messages, password reset and confirmation (when `RESEND_API_KEY` is set).
- **Admin:** dashboard, products with photo upload, orders (status, payment verification, courier, notes, WhatsApp message, refunds), categories, customers and coins, reviews moderation, messages, content editor, settings, staff and permissions, activity log.
- **SEO:** sitemap with product photos, robots, share image, Organization and WebSite structured data, product structured data, canonical links, Search Console verification (`docs/SEO-GUIDE.md`).
- **Security:** server-side pricing/stock/coupon/coin checks, bcrypt, hashed expiring tokens, role re-check on every admin request, signature-checked uploads, rate limiting, secure headers (`next.config.ts`), honeypot on review and contact forms.

## 10. Environment variables (`.env.local`, and Vercel > Environment Variables)

| Variable | Needed | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string; **include the database name** (`...mongodb.net/mewazar?...`) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | yes | NextAuth secret (`openssl rand -base64 32`) and the site URL |
| `NEXT_PUBLIC_SITE_URL` | yes | Public site URL (SEO, email links) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | yes | Google sign-in (owners and staff use this) |
| `ADMIN_EMAILS` | yes | Comma-separated owner emails |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | no | Optional GitHub sign-in |
| `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `NEXT_PUBLIC_FACEBOOK_LOGIN` | no | Optional Facebook sign-in (set the last one to `true` to show the button) |
| `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | no | Emails |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | no | Shared rate limiting |
| `GOOGLE_SITE_VERIFICATION` | no | Google Search Console verification code |

**Never commit `.env.local`** (it is in `.gitignore`). Local and live need different `NEXTAUTH_URL`, and each OAuth app
allows its own callback URL (`/api/auth/callback/google`, `/api/auth/callback/facebook`).

## 11. How to... (recipes for a developer or an AI assistant)

**Add a new setting the owner can edit.** 1) add the field to `StoreSettings` in `src/lib/settings-types.ts`; 2) add its default in
`src/lib/settings-defaults.ts`; 3) validate it in `src/lib/settings-input.ts` (or `content-input.ts` for text); 4) add the control in
`src/components/admin/SettingsEditor.tsx` (or `ContentEditor.tsx`); 5) read it with `useSettings()` in client code or `getSettings()` on the server.

**Add a page.** Create `src/app/<name>/page.tsx` (server component). Add a link in `Navbar.tsx` or `Footer.tsx`, add the URL to
`src/app/sitemap.ts`, and export `metadata`.

**Add an admin page and permission.** Add a key to `PERMISSIONS` in `src/lib/permissions.ts`, guard the page with
`await requirePage("<key>")` (`src/lib/admin-page.ts`) and the API with `getStaffWith("<key>")` (`src/lib/admin.ts`),
add the link in `AdminNav.tsx`, and record important actions with `logAction(...)` (`src/lib/audit.ts`).

**Add a field to products.** `src/models/Product.ts` (schema + interface), `src/types/index.ts`, `src/lib/product-input.ts`
(validation), `ProductEditor.tsx`, and the display component.

**Add a toast.** `const toast = useToast(); toast.success("Title", "Message")` (also `info`, `error`).
Before a full page reload use `queueToast({...})`.

**Add a payment gateway.** Follow `docs/PAYMENT-GATEWAY-GUIDE.md` (one adapter file + registry entry).

**Change colours or fonts.** Edit the tokens at the top of `src/app/globals.css`; fonts in `src/app/layout.tsx`.

**Change product photos.** Replace files in `public/products/` (same filename) or upload per product in the admin.
The photo notes and rights warning are in `docs/PRODUCT-PHOTOS.md`.

**Add a category.** No code: Admin > Categories.

## 12. Gotchas learned while building (avoid repeating them)
- Mongoose reserves `isNew`; the product field is `isNewArrival`.
- Font CSS variables must not point at themselves (`--font-heading`/`--font-body` are the names used, so they differ from the `next/font` variable names).
- SVG gradient `id`s break when the first SVG is inside a hidden element; the logo uses solid fills.
- Sibling React elements must not share a `key` (an earlier navbar bug).
- In `Order`, the allowed payment methods are fixed (`cod`, `jazzcash`, `easypaisa`, `sadapay`, `meezan`); a new method needs a model change.
- Tailwind v4 suggests canonical class names (`z-70`, `w-4.5`) instead of arbitrary values (`z-[70]`); use the canonical form.
- Dark-mode flips tokens: never use `gold-100/300` for text on a band that is always dark; use `glow-*`.
- Staff access needs Google or GitHub; never allow a password-only or Facebook login to reach admin.
- Do not store money or trust prices from the browser.

## 13. Working conventions
- **Branches:** `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `ci/<topic>`; merge into `main` with `git merge --no-ff`.
- **Commits:** Conventional Commits, small and focused, for example `feat(cart): add free-delivery progress bar`, `fix(orders): reject unknown payment methods`.
- **Code:** TypeScript strict; comments in English explaining why; validate and recalculate on the server; owner-facing text and options belong in admin settings, not in source.
- **Before pushing:** `npm run build` must pass (CI runs it on Node 20 and 22). `.env.local` is never committed.
- **Docs:** update `README.md`, `CHANGELOG.md` and `docs/ADMIN-GUIDE.md` when behaviour changes.
- **Release notes** go in `CHANGELOG.md` (Keep a Changelog format).

## 14. Known limits and ideas
- A gateway adapter (Safepay, PayFast, JazzCash, Easypaisa) is not written yet; it needs a merchant account.
- No automatic WhatsApp messages (needs the WhatsApp Business API); the admin has a ready-made WhatsApp message button.
- No SMS or WhatsApp-code login (needs a provider).
- Email address cannot be changed by customers (security); a verified change flow could be added.
- Product photos supplied by the client show other brands; replace them with the shop's own before launch (`docs/PRODUCT-PHOTOS.md`).
- Sample testimonials are invented; switch them off in Admin > Content before launch.
- The code was written and checked without being able to run `npm install` in the authoring environment, so always run `npm run build` and test the main flows after pulling changes: browse, add to cart, checkout (COD and a manual wallet payment), sign in with Google, admin order update, review with a photo, cancel an order, My account.
- Ideas: sales charts in the dashboard, low-stock emails, back-in-stock alerts, per-product questions and answers, automatic order WhatsApp via the Business API, more languages.

## 15. Prompt for a future AI chat
Copy this into a new Claude chat, attach `PROJECT-GUIDE.md` (and the zip or the files you want changed):

```
I own the Mewazar online store (Next.js 16, React 19, TypeScript, Tailwind v4, MongoDB, NextAuth).
Read PROJECT-GUIDE.md first; it explains the structure, conventions and gotchas.

Task: <describe what you want>

Rules:
- Keep the existing structure and the conventions in section 13 of the guide.
- Validate and calculate on the server; never trust the browser.
- Anything the shop owner should change belongs in Admin settings, not hard-coded.
- Give me only the files that changed (with their full paths) so I can copy them into my project.
- Tell me the git branch name and conventional commit messages for the change.
- Explain in simple Bangla (Bangla script); keep code, comments and docs in English.
- If you cannot run the app, say so and tell me exactly what to test.
```
