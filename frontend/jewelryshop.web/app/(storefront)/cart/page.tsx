"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { CartItem } from "@/components/cart/CartItem";
import { CartSummary } from "@/components/cart/CartSummary";
import type { Cart, CartValidationIssue, ValidateCartResponse } from "@/lib/api/carts";
import { getCart, updateCartItemQuantity, removeCartItem, validateCart } from "@/lib/api/carts";
import { Card } from "@/components/ui/card";
import { getCartId, clearCartId } from "@/lib/cart/storage";
import { emitCartUpdated } from "@/lib/cart/events";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [validation, setValidation] = useState<ValidateCartResponse | null>(null);

  const issuesByVariant = useMemo(() => {
    const map = new Map<string, CartValidationIssue[]>();
    for (const item of validation?.items ?? []) {
      map.set(item.productVariantId, item.issues ?? []);
    }
    return map;
  }, [validation]);

  async function refresh() {
    const cartId = getCartId();
    if (!cartId) {
      setCart(null);
      setValidation(null);
      return;
    }

    try {
      const data = await getCart(cartId);
      setCart(data);

      const v = await validateCart(cartId);
      setValidation(v);
    } catch (e) {
      console.error(e);
      clearCartId();
      setCart(null);
      setValidation(null);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onQuantityChange(variantId: string, quantity: number) {
    if (!cart) return;
    if (!Number.isFinite(quantity) || quantity < 1) return;

    setMsg(null);
    try {
      const updated = await updateCartItemQuantity(cart.id, variantId, quantity);
      setCart(updated);
      emitCartUpdated(updated.totalQuantity);

      const v = await validateCart(updated.id);
      setValidation(v);
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się zmienić ilości (sprawdź stan magazynu).");
    }
  }

  async function onRemove(variantId: string) {
    if (!cart) return;

    setMsg(null);
    try {
      const updated = await removeCartItem(cart.id, variantId);
      setCart(updated);
      emitCartUpdated(updated.totalQuantity);

      const v = await validateCart(updated.id);
      setValidation(v);
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się usunąć pozycji.");
    }
  }

  async function onCheckout() {
    if (!cart) return;

    setMsg(null);
    try {
      const v = await validateCart(cart.id);
      setValidation(v);

      if (!v.isValid) {
        setMsg("Koszyk wymaga poprawek przed płatnością.");
        return;
      }

      setMsg("Koszyk OK. Można przejść do płatności.");
      router.push("/checkout");
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się zwalidować koszyka.");
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-white">Koszyk</h1>
          <p className="text-sm text-slate-300">Sprawdź produkty przed przejściem do płatności.</p>
        </div>
        <Link href="/products" className="text-sm text-primary hover:text-primary/80">
          Kontynuuj zakupy →
        </Link>
      </div>

      {msg && (
        <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">{msg}</div>
      )}

      {!cart || cart.items.length === 0 ? (
        <Card className="p-6 text-sm text-slate-300">Koszyk jest pusty.</Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            {cart.items.map((item) => (
              <CartItem
                key={item.productVariantId}
                item={item}
                issues={issuesByVariant.get(item.productVariantId) ?? []}
                onQuantityChange={onQuantityChange}
                onRemove={onRemove}
              />
            ))}
          </div>

          <CartSummary cart={cart} validation={validation} onCheckout={onCheckout} />
        </div>
      )}
    </section>
  );
}
