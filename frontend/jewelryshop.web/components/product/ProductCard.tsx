import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/format/money";
import type { ProductListItem } from "@/lib/api/products";

function getPriceLabel(p: ProductListItem) {
  // Preferuj min/max z paginacji
  if (typeof p.minPrice === "number" && typeof p.maxPrice === "number") {
    if (p.minPrice === p.maxPrice) return formatMoney(p.minPrice);
    return `${formatMoney(p.minPrice)} – ${formatMoney(p.maxPrice)}`;
  }

  // Fallback na stary model (gdyby backend jeszcze czasem zwracał price)
  if (typeof p.price === "number") return formatMoney(p.price);

  return "—";
}

export function ProductCard({ product }: { product: ProductListItem }) {
  const href = `/products/${encodeURIComponent(product.slug)}`;

  const quantity =
    typeof product.totalQuantity === "number"
      ? product.totalQuantity
      : typeof (product as any).quantity === "number"
        ? (product as any).quantity
        : undefined;

  const inStock = typeof quantity === "number" ? quantity > 0 : true;

  return (
    <Card className="flex h-full flex-col gap-4">
      <Link href={href} className="block">
        <div className="aspect-square w-full overflow-hidden rounded-2xl bg-slate-800/60">
          {product.mainImageUrl ? (
            <img
              src={product.mainImageUrl}
              alt={product.name}
              className="h-full w-full object-cover transition-transform hover:scale-[1.02]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
              Brak zdjęcia
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">{product.name}</h3>
          <p className="text-xs text-slate-400">{product.slug}</p>
        </div>

        {product.description && <p className="text-sm text-slate-300 line-clamp-3">{product.description}</p>}

        <div className="mt-auto flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-primary">{getPriceLabel(product)}</span>

            {typeof quantity === "number" && (
              <span className={`text-xs ${inStock ? "text-slate-400" : "text-red-300"}`}>
                {inStock ? `${quantity} dostępnych` : "Brak na stanie"}
              </span>
            )}
          </div>

          <Link href={href} className="text-xs text-slate-300 hover:text-white">
            Zobacz →
          </Link>
        </div>
      </div>
    </Card>
  );
}
