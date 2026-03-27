"use client";

import { Button } from "@/components/ui/button";
import type { CartValidationViewModel, CartViewModel } from "@/features/cart/types.ts";
import { formatMoney } from "@/lib/format/money";

type Props = {
  cart: CartViewModel;
  validation: CartValidationViewModel | null;
  onCheckout: () => void;
};

export function CartSummary({ cart, validation, onCheckout }: Props) {
  const isBlocked = validation ? !validation.isValid : false;

  return (
    <aside className="sticky top-20 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h3 className="text-4xl font-bold text-zinc-900">Podsumowanie</h3>

      {validation && !validation.isValid && (
        <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          Część produktów jest niedostępna lub przekracza stan magazynowy.
        </div>
      )}

      {validation && validation.isValid && validation.hasWarnings && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          Uwaga: cena części produktów zmieniła się od czasu dodania do koszyka.
        </div>
      )}

      <div className="mt-6 space-y-3 text-lg text-zinc-700">
        <div className="flex items-center justify-between">
          <span>Produkty ({cart.totalQuantity})</span>
          <span>{formatMoney(cart.total)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Dostawa</span>
          <span>Do wyboru w checkout</span>
        </div>
        <div className="flex items-center justify-between border-t border-zinc-200 pt-3 text-3xl font-bold text-zinc-900">
          <span>Razem</span>
          <span>{formatMoney(cart.total)}</span>
        </div>
      </div>

      <Button className="mt-6 w-full bg-lime-600 text-lg hover:bg-lime-700" disabled={isBlocked} onClick={onCheckout}>
        Przejdź do checkoutu
      </Button>
      <p className="mt-3 text-center text-xs text-zinc-500">Bezpieczna płatność i szybka dostawa.</p>
    </aside>
  );
}
