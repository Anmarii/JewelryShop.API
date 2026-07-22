import type { Locale } from "@/lib/i18n/config";
import type { ProductDetails, ProductListItem } from "@/features/catalog/api";

type LocalizableProduct = ProductListItem | ProductDetails;

export function getLocalizedProduct(product: LocalizableProduct, locale: Locale) {
  const useGerman = locale === "de";

  return {
    name: useGerman && product.nameDe?.trim() ? product.nameDe : product.name,
    description: useGerman && product.descriptionDe?.trim() ? product.descriptionDe : product.description,
  };
}