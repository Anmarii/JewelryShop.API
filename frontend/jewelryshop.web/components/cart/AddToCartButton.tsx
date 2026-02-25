"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getCurrentCart  } from "@/lib/api/carts";
import { getCartId } from "@/lib/cart/storage";
import { addToCart, isCartConflictError } from "@/lib/cart/cartActions";

type Props = {
  productVariantId?: string;
  availableQuantity: number;
};

export function AddToCartButton({ productVariantId, availableQuantity }: Props) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [quantityInCart, setQuantityInCart] = useState(0);

  const isOutOfStock = availableQuantity <= 0;
  const reachedCartLimit = quantityInCart >= availableQuantity && availableQuantity > 0;
  const disabledByStock = isOutOfStock || reachedCartLimit;

  const buttonLabel = useMemo(() => {
    if (!productVariantId) return "Wybierz wariant";
    if (isOutOfStock) return "Brak w magazynie";
    if (reachedCartLimit) return "Maks. ilość w koszyku";
    if (loading) return "Dodaję...";

    return "Dodaj do koszyka";
  }, [isOutOfStock, loading, productVariantId, reachedCartLimit]);

  useEffect(() => {
    let cancelled = false;

    async function loadQuantityInCart() {
      if (!productVariantId) {
        setQuantityInCart(0);
        return;
      }

      const cartId = getCartId();
      if (!cartId) {
        setQuantityInCart(0);
        return;
      }

      try {
        const cart = await getCurrentCart();
        if (cancelled) return;

        const existingItem = cart.items.find((item) => item.productVariantId === productVariantId);
        setQuantityInCart(existingItem?.quantity ?? 0);
      } catch {
        if (!cancelled) setQuantityInCart(0);
      }
    }

    loadQuantityInCart();

    return () => {
      cancelled = true;
    };
  }, [productVariantId]);

  const handleAdd = async () => {
    if(!productVariantId || disabledByStock) return;
    setLoading(true);
    setMsg(null);

    try {
      await addToCart(productVariantId, 1);
      setQuantityInCart((prev) => prev + 1);
    } catch (e) {
      if (isCartConflictError(e)) {
        const maxAdditional = e.maxAdditional ?? 0;
        if (maxAdditional === 0) {
         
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
        disabled={loading || !productVariantId || disabledByStock}
        className="w-full"
        variant={disabledByStock ? "secondary" : "default"}
      >
        {buttonLabel}
      </Button>

      {msg && (
        <p className="text-sm text-red-500">
          {msg}
        </p>
      )}
    </div>
  );
}