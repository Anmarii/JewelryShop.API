"use client";

import Link from "next/link";
import Image from "next/image";
import { formatMoney } from "@/lib/format/money";
import type { CartItem as CartItemType, CartValidationIssue } from "@/lib/api/carts";
import { Button } from "@/components/ui/button";

type Props = {
  item: CartItemType;
  issues?: CartValidationIssue[];
  onQuantityChange: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function resolveImageUrl(url?: string | null) {
  if (!url) return "/file.svg";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (!API_BASE) return url;
  return `${API_BASE.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

export function CartItem({ item, issues = [], onQuantityChange, onRemove }: Props) {
  const inStock = item.availableQuantity > 0;
  const unitPrice = item.unitPrice ?? item.unitPriceSnapshot ?? 0;
  const lineTotal = item.lineTotal ?? item.lineTotalSnapshot ?? unitPrice * item.quantity;
  const sku = item.sku ?? item.skuSnapshot ?? "-";

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-[120px_1fr_auto] sm:items-start">
        <div className="relative h-[120px] w-[120px] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
          {item.mainImageUrl ? (
            <Image
              src={resolveImageUrl(item.mainImageUrl)}
              alt={item.productName ?? "Produkt"}
              fill
              unoptimized
              sizes="120px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-zinc-500">Brak zdjęcia</div>
          )}
        </div>

        <div>
          {item.productSlug ? (
            <Link href={`/products/${item.productSlug}`} className="text-xl font-semibold text-zinc-900 hover:text-lime-700">
              {item.productName ?? "Produkt"}
            </Link>
          ) : (
            <h3 className="text-xl font-semibold text-zinc-900">{item.productName ?? "Produkt"}</h3>
          )}

          <p className="mt-1 text-sm text-zinc-500">SKU: {sku}</p>
          <p className="mt-1 text-sm text-zinc-500">Cena sztuki: {formatMoney(unitPrice)}</p>

          {!item.isActive && <p className="mt-2 text-sm text-red-600">Produkt jest nieaktywny.</p>}
          {!inStock && <p className="mt-1 text-sm text-red-600">Produkt jest wyprzedany.</p>}

          {issues.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              {issues.map((issue, idx) => (
                <p key={idx}>• {issue.message}</p>
              ))}
            </div>
          )}
        </div>

        <div className="text-right">
          <div className="text-sm text-zinc-500">Razem</div>
          <div className="text-3xl font-bold text-zinc-900">{formatMoney(lineTotal)}</div>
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
          />
          <span className="text-xs text-zinc-500">Dostępne: {item.availableQuantity}</span>
        </div>

        <Button variant="outline" onClick={() => onRemove(item.productVariantId)}>
          Usuń
        </Button>
      </div>
    </article>
  );
}