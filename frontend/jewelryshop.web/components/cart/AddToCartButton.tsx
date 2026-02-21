"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { addToCart, isCartConflictError } from "@/lib/cart/cartActions";

type Props = {
  variantId: string;
};

export function AddToCartButton({ variantId }: Props) {
  const [loading, setLoading] = useState(false);
  const [disabledByStock, setDisabledByStock] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleAdd = async () => {
    setLoading(true);
    setMsg(null);

    try {
      await addToCart(variantId, 1);

      // jeśli wcześniej był disabled przez stock, czyścimy
      setDisabledByStock(false);
    } catch (e) {
      if (isCartConflictError(e)) {
        const maxAdditional = e.maxAdditional ?? 0;

        // 1) jeśli nic nie można już dodać → blokuj przycisk
        if (maxAdditional === 0) {
          setDisabledByStock(true);
          setMsg("Brak w magazynie lub osiągnięto maksymalną ilość w koszyku.");
        } else {
          setMsg(`Możesz dodać jeszcze maksymalnie: ${maxAdditional}`);
        }
        return;
      }

      setMsg("Nie udało się dodać do koszyka.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Button
        onClick={handleAdd}
        disabled={loading || disabledByStock}
        className="w-full"
        variant={disabledByStock ? "secondary" : "default"}
      >
        {disabledByStock ? "Wyprzedane / Maks. w koszyku" : loading ? "Dodaję..." : "Dodaj do koszyka"}
      </Button>

      {msg && (
        <p className="text-sm text-red-500">
          {msg}
        </p>
      )}
    </div>
  );
}