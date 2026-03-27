"use client";

import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { CartItemViewModel, CartValidationIssue } from "@/features/cart/types.ts";
import { formatMoney } from "@/lib/format/money";

type Props = {
  item: CartItemViewModel;
  issues?: CartValidationIssue[];
  onQuantityChange: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
  isBusy?: boolean;
};

export function CartItem({ item, issues = [], onQuantityChange, onRemove, isBusy = false }: Props) {
  const inStock = item.availableQuantity > 0;

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-[120px_1fr_auto] sm:items-start">
        <div className="relative h-[120px] w-[120px] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
          {item.imageUrl ? (
            <Image src={item.imageUrl} alt={item.productName} fill unoptimized sizes="120px" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-zinc-500">Brak zdjęcia</div>
          )}
        </div>

        <div>
          {item.productSlug ? (
            <Link href={`/products/${item.productSlug}`} className="text-xl font-semibold text-zinc-900 hover:text-lime-700">
              {item.productName}
            </Link>
          ) : (
            <h3 className="text-xl font-semibold text-zinc-900">{item.productName}</h3>
          )}

          <p className="mt-1 text-sm text-zinc-500">SKU: {item.sku}</p>
          <p className="mt-1 text-sm text-zinc-500">Cena sztuki: {formatMoney(item.unitPrice)}</p>

          {!item.isActive && <p className="mt-2 text-sm text-red-600">Produkt jest nieaktywny.</p>}
          {!inStock && <p className="mt-1 text-sm text-red-600">Produkt jest wyprzedany.</p>}

          {issues.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              {issues.map((issue, idx) => (
                <p key={`${issue.code}-${idx}`}>• {issue.message}</p>
              ))}
            </div>
          )}
        </div>

        <div className="text-right">
          <div className="text-sm text-zinc-500">Razem</div>
          <div className="text-3xl font-bold text-zinc-900">{formatMoney(item.lineTotal)}</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-700">Ilość</span>
          <input
            className="w-20 rounded-lg border border-zinc-300 px-3 py-2 text-center text-sm"
            type="number"
            min={1}
            max={Math.max(1, item.availableQuantity)}
            value={item.quantity}
            onChange={(e) => onQuantityChange(item.productVariantId, Number(e.target.value))}
            disabled={isBusy}
          />
          <span className="text-xs text-zinc-500">Dostępne: {item.availableQuantity}</span>
        </div>

        <Button variant="outline" onClick={() => onRemove(item.productVariantId)} disabled={isBusy}>
          Usuń
        </Button>
      </div>
    </article>
  );
}
