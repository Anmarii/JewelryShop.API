"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { Card } from "@/components/ui/card";
import { addItemToCurrent } from "@/features/cart/api";
import { formatMoney } from "@/lib/format/money";
import { getProductBySlug , type ProductListItem } from "@/features/catalog/api";
import { emitCartUpdated } from "@/lib/cart/events";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { getLocalizedProduct } from "@/features/catalog/localizedProduct";

const STORAGE_SCROLL_KEY = "products-scroll-y";
const STORAGE_PRODUCT_KEY = "products-last-clicked";
const STORAGE_LIST_URL_KEY = "products-list-url";

function getPriceLabel(p: ProductListItem) {
  if (typeof p.minPrice === "number" && typeof p.maxPrice === "number") {
    if (p.minPrice === p.maxPrice) return formatMoney(p.minPrice);
    return `${formatMoney(p.minPrice)} – ${formatMoney(p.maxPrice)}`;
  }

  if (typeof p.price === "number") return formatMoney(p.price);

  return "—";
}

export function ProductCard({ product }: { product: ProductListItem })
 {
  const { locale, t } = useI18n();
  const localizedProduct = getLocalizedProduct(product, locale);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [adding, setAdding] = useState(false);
  const [addMsg, setAddMsg] = useState<string | null>(null);

  const href = `/products/${encodeURIComponent(product.slug)}`;
  const anchorId = `product-${product.slug}`;

  const quantity =
    typeof product.totalQuantity === "number"
      ? product.totalQuantity
      : typeof product.quantity === "number"
        ? product.quantity
        : undefined;

  const inStock = typeof quantity === "number" ? quantity > 0 : true;

  const handleNavigateToDetails = () => {
    const qs = searchParams.toString();
    const currentUrl = `${pathname}${qs ? `?${qs}` : ""}`;

    sessionStorage.setItem(STORAGE_SCROLL_KEY, String(window.scrollY));
    sessionStorage.setItem(STORAGE_PRODUCT_KEY, product.slug);
    sessionStorage.setItem(STORAGE_LIST_URL_KEY, currentUrl);
  };
   const handleQuickAddToCart = async () => {
    if (adding || !inStock) return;

    setAdding(true);
    setAddMsg(null);

    try {
      const details = await getProductBySlug(product.slug);
      const firstAvailableVariant = details.variants.find((variant) => variant.quantity > 0);

      if (!firstAvailableVariant) {
        setAddMsg(t.product.noVariant);
        return;
      }

      const updatedCart = await addItemToCurrent({
        productVariantId: firstAvailableVariant.id,
        quantity: 1,
      });
      emitCartUpdated(updatedCart.totalQuantity);
      setAddMsg(t.product.added);
    } catch {
      setAddMsg(t.product.addError);
    } finally {
      setAdding(false);
    }
  };
    

  return (
    <Card
      id={anchorId}
      className="group flex h-full scroll-mt-32 flex-col overflow-hidden rounded-3xl border border-border/80 bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-card"
    >
      <Link href={href} onClick={handleNavigateToDetails} className="relative block">
        <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
          {product.mainImageUrl ? (
            <Image
              src={product.mainImageUrl}
              alt={localizedProduct.name}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
              {t.common.noImage}
            </div>
          )}

          <div className="absolute left-3 top-3 rounded-full bg-violet-red px-3 py-1 text-[11px] font-semibold text-white">
            {t.product.flashDeal}
          </div>

          {typeof quantity === "number" && !inStock && (
            <div className="absolute right-3 top-3 rounded-full bg-onyx px-3 py-1 text-[11px] font-semibold text-white">
              {t.product.soldOut}
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{product.slug}</p>
        <h3 className="line-clamp-2 text-base font-semibold text-foreground">{localizedProduct.name}</h3>

        {product.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{localizedProduct.description}</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <span className="text-lg font-bold text-foreground">{getPriceLabel(product)}</span>
            {typeof quantity === "number" && inStock && (
              <p className="text-xs text-emerald-700">{quantity} {t.product.available}</p>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => void handleQuickAddToCart()}
              disabled={adding || !inStock}
              className="inline-flex items-center rounded-full bg-lime-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-lime-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {adding ? t.product.adding : t.product.addToCart}
            </button>

            <Link
              href={href}
              onClick={handleNavigateToDetails}
              className="inline-flex items-center rounded-full border border-border px-4 py-2 text-xs font-semibold text-foreground transition hover:border-accent hover:text-accent"
            >
              {t.product.see}
            </Link>
          </div>
        </div>
        {addMsg && <p className="pt-1 text-xs text-muted-foreground">{addMsg}</p>}
      </div>
    </Card>
  );
}