"use client";

import React from "react";
import { useSettings } from "@/context/SettingsContext";
import { BRAND, whatsappLink } from "@/data/brand";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

/** WhatsApp logo mark (same shape as the floating button). */
export function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={`fill-current ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
    </svg>
  );
}

interface AskOnWhatsAppProps {
  productName: string;
  slug: string;
  /** Pack size the visitor is looking at, added to the message. */
  pack?: string;
  /** "full" is a wide button for the product page; "icon" is a small round button for cards. */
  variant?: "full" | "icon";
}

/**
 * Opens WhatsApp with a ready message about this product (name, pack and link), so a customer
 * can ask anything about it directly. The number comes from Admin > Settings.
 */
export default function AskOnWhatsApp({ productName, slug, pack, variant = "full" }: AskOnWhatsAppProps) {
  const { tr } = useLocale();
  const { contact, brand } = useSettings();
  const message = `Hello ${brand.name}, I have a question about "${productName}"${pack ? ` (${pack})` : ""}. ${BRAND.siteUrl}/product/${slug}`;
  const href = whatsappLink(message, contact.whatsapp);

  if (variant === "icon") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Ask about ${productName} on WhatsApp`}
        title={tr("Ask about this product on WhatsApp")}
        className="grid h-11 w-11 place-items-center rounded-full bg-surface/90 text-[#0b6b5f] dark:text-[#4ade80] shadow-xs backdrop-blur transition hover:scale-110 hover:bg-[#25D366] hover:text-[#0b2e13] active:scale-90"
      >
        <WhatsAppIcon className="h-[18px] w-[18px]" />
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center gap-2.5 rounded-xl border border-[#25D366]/40 bg-[#25D366]/10 px-4 py-3 text-sm font-bold text-[#0b6b5f] dark:text-[#4ade80] transition hover:bg-[#25D366] hover:text-[#0b2e13]"
    >
      <WhatsAppIcon />
      <Tr>Ask about this product on WhatsApp</Tr>
    </a>
  );
}
