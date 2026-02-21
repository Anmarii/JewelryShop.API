"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProductDetails, ProductVariant } from "@/lib/api/products";
import { formatMoney } from "@/lib/format/money";

import { VariantSelector } from "@/components/product/VariantSelector";
import { AddToCartButton } from "@/components/cart/AddToCartButton";

type Props = {
  product: ProductDetails;
};

export function ProductDetailsClient({ product }: Props) {
  const variants = product.variants ?? [];

  const defaultVariant = useMemo<ProductVariant | undefined>(() => {
    return variants[0];
  }, [variants]);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(defaultVariant);

  // gdy produkt/variants się zmienią (np. nawigacja między slugami),
  // ustaw domyślny wariant ponownie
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

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-white">{product.name}</h1>

        {product.description && (
          <p className="text-sm text-slate-300">{product.description}</p>
        )}

        <div className="text-lg text-primary">{displayPrice}</div>
      </header>

      <div className="space-y-3">
        <h2 className="text-lg font-medium text-white">Warianty</h2>
        <VariantSelector
          variants={variants}
          defaultVariantId={defaultVariant?.id}
          onChange={(v) => setSelectedVariant(v)}
        />
      </div>

      <div className="space-y-2">
        <AddToCartButton
          productVariantId={selectedVariant?.id}
          availableQuantity={selectedVariant?.quantity ?? 0}
        />
      </div>
    </div>
  );
}
