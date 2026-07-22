"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProductDetails, ProductVariant } from "@/features/catalog/api";
import { formatMoney } from "@/lib/format/money";

import { VariantSelector } from "@/components/product/VariantSelector";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { getLocalizedProduct } from "@/features/catalog/localizedProduct";

type Props = {
  product: ProductDetails;
};

export function ProductDetailsClient({ product }: Props) {
  const { locale, t } = useI18n();
  const localizedProduct = getLocalizedProduct(product, locale);
  const variants = useMemo(() => product.variants ?? [], [product.variants]);

  const defaultVariant = useMemo<ProductVariant | undefined>(() => variants[0], [variants]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(defaultVariant);

  useEffect(() => {
    setSelectedVariant(defaultVariant);
  }, [defaultVariant]);

  const displayPrice = useMemo(() => {
    if (selectedVariant) return formatMoney(selectedVariant.price);

    if (typeof product.price === "number") return formatMoney(product.price);

    if (typeof product.minPrice === "number" && typeof product.maxPrice === "number") {
      if (product.minPrice === product.maxPrice) return formatMoney(product.minPrice);
      return `${formatMoney(product.minPrice)} – ${formatMoney(product.maxPrice)}`;
    }

    return "—";
  }, [selectedVariant, product.price, product.minPrice, product.maxPrice]);

  const availableQty = selectedVariant?.quantity ?? 0;
  const isInStock = availableQty > 0;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-55" />

        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-accent" />
              {t.product.craft}
            </span>

            {selectedVariant?.sku && (
              <span className="rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
                SKU: {selectedVariant.sku}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{localizedProduct.name}</h1>

          {localizedProduct.description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{localizedProduct.description}</p>
          )}

          <div className="flex items-end justify-between gap-4">
            <div className="text-2xl font-semibold text-gold">{displayPrice}</div>

            {/* Stock status */}
            <div className="text-right">
              {isInStock ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-foreground backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  {availableQty} {t.product.inStock}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-xs text-foreground backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-destructive" />
                  {t.product.outOfStock}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* VARIANTS */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-soft">
        <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-45" />

        <div className="relative space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-foreground">{t.product.variants}</h2>

            {selectedVariant && (
              <span className="text-xs text-muted-foreground">
                {t.product.selected}:{" "}
                <span className="font-medium text-foreground">
                  {[
                    selectedVariant.size,
                    selectedVariant.material,
                    selectedVariant.color,
                  ]
                    .filter(Boolean)
                    .join(" / ") || "—"}
                </span>
              </span>
            )}
          </div>

          <VariantSelector
            variants={variants}
            defaultVariantId={defaultVariant?.id}
            onChange={(v) => setSelectedVariant(v)}
          />

          <div className="text-xs text-muted-foreground">
            {t.product.tip}
          </div>
        </div>
      </div>

      {/* ADD TO CART */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-rain-sheen opacity-35" />
        <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-35" />

        <div className="relative space-y-3">
          <div className="text-sm text-muted-foreground">
            {t.product.addHint}
          </div>

          <AddToCartButton
            productVariantId={selectedVariant?.id}
            availableQuantity={availableQty}
          />

          {!selectedVariant && (
            <div className="text-xs text-muted-foreground">
              {t.product.chooseVariantHint}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}