# Getting found on Google

## What the site already does
- A sitemap at `/sitemap.xml` (pages, categories, every product and its photos) and `/robots.txt`.
- A title, description and share image for every page, a canonical address for every product.
- schema.org data: the shop (name, logo, contact, social profiles), a site search box, and each product (price, stock, rating, photos).
- Fast pages: server rendering with a one-minute cache, optimised WebP photos, no heavy scripts.

## What only you can do (the site cannot do these)
Search engines decide the ranking. A new brand name does not appear in the first results the same day. These steps
are what actually makes "Mewazar" show up when people search for it:

1. **Google Search Console** (free): https://search.google.com/search-console
   - Add your domain as a property. Choose "HTML tag" verification and copy the `content` value into the
     `GOOGLE_SITE_VERIFICATION` environment variable (Vercel > Settings > Environment Variables), then redeploy and press Verify.
   - Open **Sitemaps** and submit `https://YOUR-DOMAIN/sitemap.xml`.
   - Use **URL inspection** on the home page and press **Request indexing**.
2. **Google Business Profile** (free): add the shop with your phone number, address or service area and website.
3. **Same name everywhere:** use exactly the same shop name on Facebook, Instagram, TikTok, YouTube and WhatsApp
   Business, and put those links in Admin > Settings > Social media links. They are added to the site's data.
4. **Real links to your site:** put the website link in every social profile, and ask suppliers, friends or local
   blogs to link to it. A few honest links matter more than many poor ones.
5. **Fresh content:** add products with good descriptions (what it is, where it is from, how to use it), publish
   real customer reviews, and keep prices and stock current.
6. A shop name that is easy to spell and not already used by other shops ranks much faster.

Indexing usually takes a few days to a few weeks, and the first brand-name results are your own pages and social profiles.
