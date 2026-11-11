import React from "react";
import { BRAND } from "@/data/brand";
import type { StoreSettings } from "@/lib/settings-types";

/**
 * schema.org data that helps Google understand the shop: who it is, how to contact it,
 * and that the site has its own search (a search box can appear under the result).
 */
export default function StructuredData({ settings }: { settings: StoreSettings }) {
  const sameAs = Object.values(settings.social).filter((url) => url.startsWith("https://"));

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${BRAND.siteUrl}/#organization`,
    name: settings.brand.name,
    url: BRAND.siteUrl,
    logo: settings.brand.logoUrl ? `${BRAND.siteUrl}${settings.brand.logoUrl}` : `${BRAND.siteUrl}/icon.svg`,
    description: `${settings.brand.name}: ${BRAND.slogan}. Raw honey, nuts, dry fruits, dates, spices and ghee with Cash on Delivery in ${BRAND.country}.`,
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: settings.contact.phone,
        email: settings.contact.supportEmail,
        contactType: "customer service",
        areaServed: "PK",
        availableLanguage: ["English", "Urdu"],
      },
    ],
    ...(sameAs.length ? { sameAs } : {}),
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BRAND.siteUrl}/#website`,
    name: settings.brand.name,
    url: BRAND.siteUrl,
    inLanguage: "en",
    publisher: { "@id": `${BRAND.siteUrl}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${BRAND.siteUrl}/shop?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  // "<" is escaped so the text can never close the script tag
  const json = JSON.stringify([organization, website]).replace(/</g, "\\u003c");

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
