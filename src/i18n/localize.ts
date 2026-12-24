import type { Locale } from "./config";
import type { Product } from "@/types";

/** Display text for a product. Urdu is used only when the admin entered it; otherwise English is shown. */
export function productText(product: Product, locale: Locale) {
  return {
    name: locale === "ur" && product.nameUr ? product.nameUr : product.name,
    description: locale === "ur" && product.descriptionUr ? product.descriptionUr : product.description,
  };
}
