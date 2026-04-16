"use client";

import { useEffect, useState } from "react";
import type { ProductVariant } from "@/features/catalog/api";
import { formatMoney } from "@/lib/format/money";

type Props = {
  variants: ProductVariant[];
  defaultVariantId?: string;
  onChange?: (variant: ProductVariant) => void;
};

export function VariantSelector({ variants, defaultVariantId, onChange }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(defaultVariantId ?? null);

  useEffect(() => {
    if (!variants.length) return;

    const initial =
      variants.find((v) => v.id === defaultVariantId)?.id ?? variants[0].id;

    setSelectedId(initial);

    const v = variants.find((x) => x.id === initial);
    if (v) onChange?.(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultVariantId, variants.length]);

  if (!variants.length) {
    return <p className="text-sm text-slate-400">Brak dostępnych wariantów.</p>;
  }

  return (
    <div className="grid gap-3">
      {variants.map((variant) => {
        const isSelected = variant.id === selectedId;

        return (
          <button
            type="button"
            key={variant.id}
            onClick={() => {
              setSelectedId(variant.id);
              onChange?.(variant);
            }}
            className={[
              "text-left rounded-2xl border px-4 py-3 text-sm transition",
              isSelected
                ? "border-primary/60 bg-primary/10"
                : "border-slate-800 bg-slate-900/50 hover:bg-slate-900/70",
            ].join(" ")}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-white">SKU: {variant.sku}</span>
              <span className="text-primary">{formatMoney(variant.price)}</span>
            </div>

            <div className="mt-1 text-xs text-slate-400">
              {variant.size ?? "-"} • {variant.material ?? "-"} • {variant.color ?? "-"} • qty:{" "}
              {variant.quantity}
            </div>

            {isSelected && (
              <div className="mt-2 text-xs text-primary">Wybrano wariant ✓</div>
            )}
          </button>
        );
      })}
    </div>
  );
}
