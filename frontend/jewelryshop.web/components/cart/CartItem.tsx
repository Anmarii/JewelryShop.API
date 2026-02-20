"use client";

import Link from "next/link";
import { formatMoney } from "@/lib/format/money";
import type { CartItem as CartItemType, CartValidationIssue } from "@/lib/api/carts";
import { Button } from "@/components/ui/button";

type Props = {
  item: CartItemType;
  issues?: CartValidationIssue[];
  onQuantityChange: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
};

export function CartItem({ item, issues = [], onQuantityChange, onRemove }: Props) {
  const inStock = item.availableQuantity > 0;

  return (
    <div className="flex gap-4 rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3">
      <div className="h-20 w-20 overflow-hidden rounded-xl bg-slate-800/60">
        {item.mainImageUrl ? (
          <img src={item.mainImageUrl} alt={item.productName ?? "Produkt"} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-500">Brak zdjęcia</div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            {item.productSlug ? (
              <Link href={`/products/${item.productSlug}`} className="text-sm font-semibold text-white hover:text-primary">
                {item.productName ?? "Produkt"}
              </Link>
            ) : (
              <div className="text-sm font-semibold text-white">{item.productName ?? "Produkt"}</div>
            )}

            <div className="text-xs text-slate-400">SKU: {item.skuSnapshot ?? "-"}</div>

            {!item.isActive && <div className="text-xs text-red-300">Produkt nieaktywny</div>}
            {!inStock && <div className="text-xs text-red-300">Brak na stanie</div>}

            {issues.length > 0 && (
              <div className="mt-2 space-y-1 text-xs text-yellow-200">
                {issues.map((x, idx) => (
                  <div key={idx}>• {x.message}</div>
                ))}
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-sm font-semibold text-primary">{formatMoney(item.lineTotalSnapshot)}</div>
            <div className="text-xs text-slate-400">{formatMoney(item.unitPriceSnapshot)} / szt.</div>
          </div>
        </div>

        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Ilość</span>
            <input
              className="w-20 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
              type="number"
              min={1}
              max={Math.max(1, item.availableQuantity)}
              value={item.quantity}
              onChange={(e) => onQuantityChange(item.productVariantId, Number(e.target.value))}
            />
            <span className="text-xs text-slate-500">dostępne: {item.availableQuantity}</span>
          </div>

          <Button variant="outline" onClick={() => onRemove(item.productVariantId)}>
            Usuń
          </Button>
        </div>
      </div>
    </div>
  );
}
