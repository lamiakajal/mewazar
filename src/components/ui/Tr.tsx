"use client";

import { useLocale } from "@/i18n/useLocale";

/** Translates a fixed piece of interface text. Falls back to the English text when no translation exists. */
export default function Tr({ children }: { children: string }) {
  const { tr } = useLocale();
  return <>{tr(children)}</>;
}
