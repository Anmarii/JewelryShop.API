import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/format/money";
import type { ProductListItem } from "@/lib/api/products";

export function ProductCard({ product }: { product: ProductListItem }) {
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="aspect-square w-full overflow-hidden rounded-2xl bg-slate-800/60">
        {product.mainImageUrl ? (
          <img src={product.mainImageUrl} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">Brak zdjęcia</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">{product.name}</h3>
          <p className="text-xs text-slate-400">{product.slug}</p>
        </div>
        {product.description && <p className="text-sm text-slate-300">{product.description}</p>}
        <div className="mt-auto flex items-center justify-between">
          <span className="text-sm font-semibold text-primary">{formatMoney(product.price)}</span>
          <Link href={`/products/${product.slug}`} className="text-xs text-slate-300 hover:text-white">
            Zobacz →
          </Link>
        </div>
      </div>
    </Card>
  );
}