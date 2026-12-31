# Setup guide (step by step)

Follow these steps in order. Everything marked **required** is needed for the store to work.

## 0. What you need installed
- **Node.js 20.9 or newer** (https://nodejs.org, choose LTS). Check with `node -v`.
- A code editor (VS Code) and a terminal.

## 1. Install and start
```bash
cd mewazar
npm install
cp .env.example .env.local      # Windows PowerShell: Copy-Item .env.example .env.local
```
The `npm warn` messages about eslint, vulnerabilities or `allow-scripts` are normal. Ignore them (do not run `npm audit fix --force`).

## 2. MongoDB Atlas (required: the database)
1. Create a free account at https://www.mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** > Add a database user (username + password). Save the password.
3. **Network Access** > Add IP address > **Allow access from anywhere** (`0.0.0.0/0`). Needed for Vercel and your laptop.
4. **Database** > Connect > Drivers > copy the connection string. Put your password in it and add a database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/mewazar?retryWrites=true&w=majority`
5. Paste it as `MONGODB_URI` in `.env.local`.
   If the password has special characters (`@ : / ?`), URL-encode them.

## 3. NextAuth secret (required)
Generate a random secret and set it as `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
```
(No openssl on Windows? Use any 32+ character random string.)
Set `NEXTAUTH_URL=http://localhost:3000` and `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for now.

## 4. Google sign-in (required for the admin login)
1. https://console.cloud.google.com > create a project > **APIs & Services** > **OAuth consent screen** (External, fill the basics).
2. **Credentials** > Create credentials > **OAuth client ID** > Web application.
3. Authorised redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-DOMAIN/api/auth/callback/google` (add after you deploy)
4. Copy the Client ID and Client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

## 5. Facebook and GitHub sign-in (both optional)
The login page shows **Continue with Google** by default. To add Facebook, create an app at
https://developers.facebook.com (product: Facebook Login), set the valid redirect URI to
`https://YOUR-DOMAIN/api/auth/callback/facebook`, then add `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` and
`NEXT_PUBLIC_FACEBOOK_LOGIN=true`. Staff (admin and moderators) must still sign in with Google or GitHub.
Signing in with a phone number or a WhatsApp code needs an SMS or WhatsApp provider and is not included.

### GitHub (optional)
GitHub > Settings > Developer settings > OAuth Apps > New. Callback URL:
`http://localhost:3000/api/auth/callback/github` (add the live one later). Put the ID and secret in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
If you skip it, remove the GitHub button or leave it unused.

## 6. Admin access (required)
Set `ADMIN_EMAILS=your@gmail.com` (the exact email of the Google/GitHub account you will sign in with).
Admins must sign in with Google or GitHub, never with a password.

## 7. Email with Resend (recommended)
Used for order confirmations, status updates, password reset and email confirmation.
1. Sign up at https://resend.com and create an API key: `RESEND_API_KEY`.
2. Verify your domain in Resend, then set `EMAIL_FROM=Mewazar <orders@yourdomain.com>`.
   (Without a verified domain you can only send test emails to yourself.)
3. `ADMIN_NOTIFY_EMAIL` = where new-order alerts and contact messages go.
Without a key the store still works. Emails are skipped, and new accounts do not need email confirmation.

## 8. Shared rate limiting with Upstash (optional)
Only needed if you run more than one server instance. Create a free Redis database at https://upstash.com and set
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## 9. Run it
```bash
npm run dev          # http://localhost:3000
npm run build        # production build (run this before deploying)
npm start            # run the production build
```

## 10. First-time store setup (in the browser)
1. Open `/login` and sign in with your admin Google account.
2. Open `/admin/products` and click **Import starter catalog**.
3. Open `/admin/settings`: enter your real WhatsApp number, phone, email, payment account numbers, delivery charge, coupons and couriers. Save.
   Then open `/admin/content` to set your shop name, logo, home page text and policy pages, and `/admin/categories` to adjust the categories.
4. Replace starter products with real ones: upload photos, set prices and stock.

## 11. Deploy on Vercel
1. Push the project to a **private** GitHub repository (never commit `.env.local`).
2. https://vercel.com > Add New Project > import the repo.
3. Add every variable from `.env.local` in Project Settings > Environment Variables. Change:
   - `NEXTAUTH_URL=https://YOUR-DOMAIN`
   - `NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN`
4. Deploy. Then add the live callback URLs in Google (and GitHub) as shown above.
5. Add your domain in Vercel > Domains and follow the DNS instructions.

## 12. Before you announce the store (checklist)
- [ ] Real WhatsApp, phone, email and address in Settings
- [ ] Real payment account numbers in Settings (check each one twice)
- [ ] Real product photos, prices and stock
- [ ] Place a test order for each payment method, then cancel it in the admin
- [ ] Resend domain verified and a test email received
- [ ] Privacy policy and terms reviewed
- [ ] Old test accounts and test orders removed in MongoDB Atlas if needed

## 13. Make the shop searchable on Google
After the site is live, follow [docs/SEO-GUIDE.md](docs/SEO-GUIDE.md): verify the site in Google Search Console
(`GOOGLE_SITE_VERIFICATION`), submit `/sitemap.xml` and request indexing of the home page.

## Troubleshooting
- **"Please define the MONGODB_URI"**: `.env.local` is missing or the dev server was not restarted after editing it.
- **Google says redirect_uri_mismatch**: the callback URL in Google must match exactly, including `http`/`https`.
- **Admin page says "Admin access only"**: the signed-in email must be listed in `ADMIN_EMAILS`, and you must sign in with Google/GitHub (not a password). Sign out and in again after changing it.
- **Emails are not arriving**: check `RESEND_API_KEY`, the verified domain and the spam folder.
- **Images from other websites do not show**: use the Upload button instead.

## Cloudinary photo uploads (optional)
Without Cloudinary, photos you upload in the admin are stored in the database (fine for a small catalog). With Cloudinary they are
stored on a CDN, delivered as WebP/AVIF automatically, and load faster on phones.

1. Create a free account at https://cloudinary.com and open the **Console**.
2. Copy the **Cloud name**, **API Key** and **API Secret** (Console, Settings, API Keys).
3. In your hosting provider (for example Vercel, Project, Settings, Environment Variables) add:
   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. For local work put them in `.env.local`.
   Never put the API secret in code, in a `NEXT_PUBLIC_` variable, or in a chat.
4. Redeploy. In **Admin, Products** the uploader now sends photos to Cloudinary (folders `mewazar/products`, `mewazar/categories`, `mewazar/content`).
   You can drag photos in, see progress, reorder, set the main photo, replace or remove them.
5. Customers' review photos and profile pictures also go to Cloudinary (folders `mewazar/reviews`, `mewazar/avatars`). Our server still checks them first (signed in, real image type, size, hourly limit).
6. Photos you uploaded before stay where they are and keep working.

How it stays safe: the admin page asks your server for a one-time signature (staff only), then sends the photo straight to Cloudinary.
The secret never reaches the browser. Only JPG, PNG and WebP are accepted. Removing a photo in the admin does not delete it from Cloudinary;
you can clean unused files in the Cloudinary Media Library.

## Demo accounts (optional, for a separate demo site only)
Demo accounts let visitors look around as a buyer, a seller (moderator) or an admin without being able to change anything.

**Important:** the demo password is public. The Demo Admin can read every order, customer and message in the database
it signs in to, so use demo accounts **only on a separate demo or staging site that has its own demo database**, never on the live shop.

1. Create a second MongoDB database whose name contains `demo` (for example `mewazar-demo`) and point a separate deployment at it.
2. In that deployment set `ENABLE_DEMO_ACCOUNTS=true` (plus the usual variables).
3. From your computer, with the demo database in `MONGODB_URI`:
   ```bash
   npm run seed:demo -- --dry-run   # shows what would happen
   npm run seed:demo                # creates buyer@, seller@ and admin@ demo.mewazar.test
   ```
   The script refuses to run on a database whose name does not contain demo, staging, test or dev, and never changes real accounts.
4. Open `/login`: the **Demo credentials** card appears with one-click fill buttons.

Read-only is enforced on the server (`src/proxy.ts`): every request that would change data is refused for demo accounts, whatever the page shows.
Turn `ENABLE_DEMO_ACCOUNTS` off and the demo accounts stop working immediately.

## Online payments: Stripe and SSLCommerz (optional)
Cash on Delivery and the manual wallet/bank options keep working exactly as before. Stripe and SSLCommerz are extra methods.
A method appears at checkout only when (1) its keys are set on the server and (2) you switched it on in **Admin, Settings, Payment methods**.
Secret keys live only in your hosting settings, never in the admin form, code or chat. Customers pay on the provider's own page, so card details never reach your server.

**Before you start, check two business facts with each provider** (I could not verify them for you):
- Can *your business* open a merchant account with them? Stripe and SSLCommerz only onboard businesses in the countries they support.
- Can your account charge in the shop's currency (PKR)? The shop sends order totals in PKR and never converts them.
  SSLCommerz is a Bangladesh-based provider; its bKash, Nagad and Rocket wallets are Bangladeshi. If your store ID cannot settle PKR, SSLCommerz refuses
  the payment and checkout shows "online payment is not available right now" (nothing is charged). You can set `SSLCZ_CURRENCY` only if SSLCommerz confirms
  that currency for your store; the amount is not converted, so do not set a different currency just to make it pass.

### Stripe
1. Create a Stripe account and stay in **Test mode** first.
2. Developers, API keys: copy the **Secret key** into `STRIPE_SECRET_KEY`.
3. Developers, Webhooks, Add endpoint: URL `https://YOUR-DOMAIN/api/payments/webhook/stripe`, events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
   Copy the endpoint's **Signing secret** (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
4. Redeploy, then in Admin, Settings, switch **Card payment (Stripe)** on and save.
5. Test with Stripe's test card `4242 4242 4242 4242` (any future date, any CVC). The order becomes "paid" only when Stripe's signed webhook arrives.
6. Local testing: `stripe listen --forward-to localhost:3000/api/payments/webhook/stripe` (Stripe CLI) prints a temporary `whsec_...`.

### SSLCommerz
1. Register a sandbox account at https://developer.sslcommerz.com/registration/ ; they email your Store ID and Store Password.
2. Set `SSLCZ_STORE_ID` and `SSLCZ_STORE_PASSWORD`. Leave `SSLCZ_IS_LIVE` empty for the sandbox.
3. Ask SSLCommerz to allow your IPN URL `https://YOUR-DOMAIN/api/payments/webhook/sslcommerz` (set in their merchant panel under IPN settings).
   Customer return URLs are created automatically (`/api/payments/callback/sslcommerz`).
4. Redeploy, then in Admin, Settings, switch **Cards & mobile wallets (SSLCommerz)** on and save.
5. Test in the sandbox with their test cards. Every payment is re-checked with SSLCommerz's Order Validation API against your order number, amount and currency before it counts.
6. For live payments set `SSLCZ_IS_LIVE=true` with your live Store ID/Password. SSLCommerz may require your server's outgoing IP to be registered for live validation.

### How safe-by-design this is
- The amount charged is always your order total from the database, never a value from the browser.
- A payment is only marked paid after Stripe's signature check, or SSLCommerz's own validation, matches the order. Duplicate notifications are ignored.
- Stock is reserved when the order is placed (as before). Reward coins are still awarded when the order is delivered (as before).
