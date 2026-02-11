import { formatMoney } from "@/lib/format/money";
import type { CartItem as CartItemType } from "@/lib/api/carts";

export function CartItem({ item }: { item: CartItemType }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3">
      <div>
        <div className="text-sm font-semibold text-white">{item.sku ?? "Wariant"}</div>
        <div className="text-xs text-slate-400">Ilość: {item.quantity}</div>
      </div>
      <div className="text-right text-sm text-slate-200">
        <div>{formatMoney(item.unitPrice)}</div>
        <div className="text-xs text-slate-400">{formatMoney(item.lineTotal)}</div>
      </div>
    </div>
  );
}