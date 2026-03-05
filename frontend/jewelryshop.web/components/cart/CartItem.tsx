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
  const unitPrice = item.unitPrice ?? item.unitPriceSnapshot ?? 0;
  const lineTotal = item.lineTotal ?? item.lineTotalSnapshot ?? unitPrice * item.quantity;
  const sku = item.sku ?? item.skuSnapshot ?? "-";
  return (
    <article className="rounded-3xl border border-zinc-200/80 bg-white/95 p-4 shadow-sm transition hover:shadow-md">
      <div className="flex gap-4">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-zinc-100">
          {item.mainImageUrl ? (
            <img src={item.mainImageUrl} alt={item.productName ?? "Produkt"} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-500">Brak zdjęcia</div>
          )}
        </div>

       <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              {item.productSlug ? (
                <Link href={`/products/${item.productSlug}`} className="text-sm font-semibold text-zinc-900 hover:text-amber-700">
                  {item.productName ?? "Produkt"}
                </Link>
              ) : (
                <div className="text-sm font-semibold text-zinc-900">{item.productName ?? "Produkt"}</div>
              )}

             <div className="mt-1 text-xs text-zinc-500">SKU: {sku}</div>

             {!item.isActive && <div className="mt-1 text-xs text-red-600">Produkt nieaktywny</div>}
              {!inStock && <div className="mt-1 text-xs text-red-600">Brak na stanie</div>}
            </div>

             {issues.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800">
              {issues.map((x, idx) => (
                <div key={idx}>• {x.message}</div>
              ))}
            </div>
          )}


          <div className="text-right">
            <div className="text-sm font-semibold text-primary">{formatMoney(lineTotal)}</div>
            <div className="text-xs text-slate-400">{formatMoney(unitPrice)} / szt.</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-600">Ilość</span>
              <input
                className="w-20 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                type="number"
                min={1}
                max={Math.max(1, item.availableQuantity)}
                value={item.quantity}
                onChange={(e) => onQuantityChange(item.productVariantId, Number(e.target.value))}
              />
              <span className="text-xs text-zinc-500">dostępne: {item.availableQuantity}</span>
            </div>

          <Button variant="outline" onClick={() => onRemove(item.productVariantId)}>
              Usuń
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
