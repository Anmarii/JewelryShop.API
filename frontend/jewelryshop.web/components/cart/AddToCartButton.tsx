"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getCurrentCart  } from "@/features/cart/api";
import { addToCart, isCartConflictError } from "@/lib/cart/cartActions";
import { useI18n } from "@/lib/i18n/I18nProvider";
 
type Props = {
  productVariantId?: string;
  availableQuantity: number;
};

export function AddToCartButton({ productVariantId, availableQuantity }: Props) {
  const { t} = useI18n();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [quantityInCart, setQuantityInCart] = useState(0);

  const isOutOfStock = availableQuantity <= 0;
  const reachedCartLimit = quantityInCart >= availableQuantity && availableQuantity > 0;
  const disabledByStock = isOutOfStock || reachedCartLimit;

  const buttonLabel = useMemo(() => {
  if (!productVariantId) return t.product.chooseVariant;
    if (isOutOfStock) return t.product.noStock;
    if (reachedCartLimit) return t.product.maxInCart;
    if (loading) return t.product.adding;

   return t.product.addToCart;
  }, [isOutOfStock, loading, productVariantId, reachedCartLimit, t.product.addToCart, t.product.adding, t.product.chooseVariant, t.product.maxInCart, t.product.noStock]);

  useEffect(() => {
    let cancelled = false;

    async function loadQuantityInCart() {
      if (!productVariantId) {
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
         
          setMsg(t.product.conflictNone);
        } else {
          setMsg(`${t.product.maxAdditional} ${maxAdditional}`);
        }
        return;
      }

      setMsg(t.product.addError);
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