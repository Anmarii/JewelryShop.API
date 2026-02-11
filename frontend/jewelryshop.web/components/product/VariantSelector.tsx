import type { ProductVariant } from "@/lib/api/products";
import { formatMoney } from "@/lib/format/money";

export function VariantSelector({ variants }: { variants: ProductVariant[] }) {
  if (!variants.length) {
    return <p className="text-sm text-slate-400">Brak dostępnych wariantów.</p>;
  }

  return (
    <div className="grid gap-3">
      {variants.map((variant) => (
        <div
          key={variant.id}
          className="rounded-2xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-sm text-slate-300"
        >
          <div className="flex items-center justify-between">
            <span className="font-medium text-white">SKU: {variant.sku}</span>
            <span className="text-primary">{formatMoney(variant.price)}</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {variant.size ?? "-"} • {variant.material ?? "-"} • {variant.color ?? "-"} • qty: {variant.quantity}
          </div>
        </div>
      ))}
    </div>
  );
}