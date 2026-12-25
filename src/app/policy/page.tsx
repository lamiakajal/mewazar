import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import PolicyShell from "@/components/common/PolicyShell";
import { whatsappLink } from "@/data/brand";
import { getSettings } from "@/lib/settings";
import Tr from "@/components/ui/Tr";

export const metadata: Metadata = {
  title: "FAQ and policies",
  description: "Answers to common questions about honey, storage, payment, delivery and returns.",
};

export default async function PolicyPage() {
  const { contact, faq: FAQ } = await getSettings();

  return (
    <PolicyShell title="FAQ and policies" intro="Quick answers, and links to the full policies.">
      <section>
        <h2><Tr>Policies</Tr></h2>
        <ul>
          <li><Link href="/delivery-policy" className="font-bold text-heading underline"><Tr>Delivery policy</Tr></Link></li>
          <li><Link href="/return-policy" className="font-bold text-heading underline"><Tr>Return and refund policy</Tr></Link></li>
          <li><Link href="/privacy-policy" className="font-bold text-heading underline"><Tr>Privacy policy</Tr></Link></li>
          <li><Link href="/terms" className="font-bold text-heading underline"><Tr>Terms and conditions</Tr></Link></li>
        </ul>
      </section>
      <section>
        <h2><Tr>Frequently asked questions</Tr></h2>
        <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-surface">
          {FAQ.map((item) => (
            <details key={item.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-stone-900">
                {item.q}
                <span className="text-gold-600 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-stone-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
      <p>
        Still need help?{" "}
        <a href={whatsappLink(undefined, contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="font-bold text-heading underline underline-offset-2">
          <Tr>Message us on WhatsApp</Tr>
        </a>
        .
      </p>
    </PolicyShell>
  );
}
