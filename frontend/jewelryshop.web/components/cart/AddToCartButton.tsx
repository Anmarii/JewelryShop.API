"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { addItem, createCart, createCartAndAddItem } from "@/lib/api/carts";

type Props = {
  productVariantId?: string;
};

export function AddToCartButton({ productVariantId }: Props) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleClick() {
    if (!productVariantId) return;

    setLoading(true);
    setMsg(null);

    try {
      let cartId = window.localStorage.getItem("cartId");

      // 1) brak koszyka → spróbuj create+add
      if (!cartId) {
        try {
          const cart = await createCartAndAddItem({ productVariantId, quantity: 1 });
          window.localStorage.setItem("cartId", cart.id);
          setMsg("Dodano do koszyka ✔");
          return;
        } catch (e) {
          // jeśli backend nie ma tego endpointu, dostaniesz 405
          if (e instanceof ApiError && e.status === 405) {
            // fallback poniżej
          } else {
            throw e;
          }
        }

        // fallback: create cart
        const newCart = await createCart();
        cartId = newCart.id;
        window.localStorage.setItem("cartId", cartId);
      }

      // 2) dodaj do istniejącego
      await addItem(cartId, { productVariantId, quantity: 1 });

      setMsg("Dodano do koszyka ✔");
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się dodać do koszyka.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button onClick={handleClick} disabled={loading || !productVariantId}>
        {loading ? "Dodawanie..." : "Dodaj do koszyka"}
      </Button>

      {msg && <div className="text-xs text-slate-400">{msg}</div>}
    </div>
  );
}
