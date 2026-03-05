"use client";

import { formatMoney } from "@/lib/format/money";
import type { Cart, ValidateCartResponse } from "@/lib/api/carts";
import { Button } from "@/components/ui/button";

export function CartSummary({
  cart,
  validation,
  onCheckout,
}: {
  cart: Cart;
  validation: ValidateCartResponse | null;
  onCheckout: () => void;
}) {
  const isBlocked = validation ? !validation.isValid : false;

  return (
    <aside className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-zinc-900">Podsumowanie</h3>

      {validation && !validation.isValid && (
        <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700">
          Koszyk wymaga poprawek (niedostępne produkty / ilości).
        </div>
      )}

      {validation && validation.isValid && validation.hasWarnings && (
         <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
          Uwaga: część cen mogła się zmienić.
        </div>
      )}

      <div className="mt-5 space-y-3 text-sm text-zinc-600">
        <div className="flex items-center justify-between">
          <span>Produkty ({cart.totalQuantity})</span>
          <span className="text-zinc-900">{formatMoney(cart.total)}</span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Dostawa</span>
          <span className="text-zinc-900">{formatMoney(0)}</span>
        </div>
         <div className="flex items-center justify-between border-t border-zinc-200 pt-3 text-base font-semibold text-zinc-900">
          <span>Razem</span>
          <span>{formatMoney(cart.total)}</span>
        </div>
      </div>

      <Button className="mt-6 w-full" disabled={isBlocked} onClick={onCheckout}>
        Przejdź do płatności
      </Button>
    <p className="mt-3 text-center text-xs text-zinc-500">Bezpieczna płatność i szybka wysyłka.</p>
    </aside>
  );
}