"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Card } from "@/components/ui/card";
import { CartItem } from "@/components/cart/CartItem";
import { CartSummary } from "@/components/cart/CartSummary";

import type { Cart, CartValidationIssue, ValidateCartResponse } from "@/lib/api/carts";
import {
  getCurrentCart,
  removeCurrentCartItem,
  updateCurrentCartItemQuantity,
  validateCurrentCart,
} from "@/lib/api/carts";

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

  useEffect(() => {
    let cancelled = false;

    void Promise.all([getCurrentCart(), validateCurrentCart()])
      .then(([c, v]) => {
        if (cancelled) return;
        setCart(c);
        setValidation(v);
        emitCartUpdated(c.totalQuantity ?? 0);
      })
      .catch((e) => {
        if (cancelled) return;
        console.error(e);
        setCart(null);
        setValidation(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function onQuantityChange(variantId: string, quantity: number) {
    if (!Number.isFinite(quantity) || quantity < 1) return;

    setMsg(null);
    try {
      const updated = await updateCurrentCartItemQuantity(variantId, quantity);
      setCart(updated);
      emitCartUpdated(updated.totalQuantity);
      setValidation(await validateCurrentCart());
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się zmienić ilości. Sprawdź dostępność produktu.");
    }
  }

  async function onRemove(variantId: string) {
    setMsg(null);
    try {
      const updated = await removeCurrentCartItem(variantId);
      setCart(updated);
      emitCartUpdated(updated.totalQuantity);
      setValidation(await validateCurrentCart());
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się usunąć pozycji z koszyka.");
    }
  }

  async function onCheckout() {
    setMsg(null);
    try {
      const v = await validateCurrentCart();
      setValidation(v);

      if (!v.isValid) {
        setMsg("Przed checkoutem popraw ilości lub usuń niedostępne produkty.");
        return;
      }
      router.push("/checkout");
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się przejść do checkoutu.");
    }
  }

  const continueShoppingHref = "/products";

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-bold text-zinc-900">Twój koszyk</h1>
          <Link href={continueShoppingHref} className="text-sm font-medium text-lime-700 hover:text-lime-800">
            + Dodaj więcej produktów
          </Link>
        </div>
      </Card>

      {msg && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">{msg}</div>
      )}

      {!cart || cart.items.length === 0 ? (
        <Card className="rounded-2xl border border-zinc-200 bg-white p-8 text-zinc-600">
          Koszyk jest pusty. Dodaj produkty, aby przejść do checkoutu.
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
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