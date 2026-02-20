"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { addToCart } from "@/lib/cart/cartActions";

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
      await addToCart(productVariantId, 1);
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
