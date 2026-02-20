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
    <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
      <h3 className="text-base font-semibold text-white">Podsumowanie</h3>

      {validation && !validation.isValid && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          Koszyk wymaga poprawek (niedostępne produkty / ilości).
        </div>
      )}

      {validation && validation.isValid && validation.hasWarnings && (
        <div className="mt-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3 text-xs text-yellow-200">
          Uwaga: część cen mogła się zmienić.
        </div>
      )}

      <div className="mt-4 space-y-2 text-sm text-slate-300">
        <div className="flex items-center justify-between">
          <span>Produkty ({cart.totalQuantity})</span>
          <span>{formatMoney(cart.total)}</span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Dostawa</span>
          <span>0,00 zł</span>
        </div>
        <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-base font-semibold text-white">
          <span>Razem</span>
          <span>{formatMoney(cart.total)}</span>
        </div>
      </div>

      <Button className="mt-6 w-full" disabled={isBlocked} onClick={onCheckout}>
        Przejdź do płatności
      </Button>
    </div>
  );
}
