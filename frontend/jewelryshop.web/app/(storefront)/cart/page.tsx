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
  validateCurrentCart,
  updateCurrentCartItemQuantity,
  removeCurrentCartItem,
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

      const v = await validateCurrentCart();
      setValidation(v);
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się zmienić ilości (sprawdź stan magazynu).");
    }
  }

  async function onRemove(variantId: string) {
    setMsg(null);
    try {
      const updated = await removeCurrentCartItem(variantId);
      setCart(updated);
      emitCartUpdated(updated.totalQuantity);

      const v = await validateCurrentCart();
      setValidation(v);
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się usunąć pozycji.");
    }
  }

  async function onCheckout() {
    setMsg(null);
    try {
      const v = await validateCurrentCart();
      setValidation(v);

      if (!v.isValid) {
        setMsg("Koszyk wymaga poprawek przed płatnością.");
        return;
      }
      router.push("/checkout");
    } catch (e) {
      console.error(e);
      setMsg("Nie udało się zwalidować koszyka.");
    }
  }

  const firstProductSlug = cart?.items.find((x) => x.productSlug)?.productSlug;
  const firstProductAnchor = firstProductSlug ? encodeURIComponent(firstProductSlug) : null;
  const continueShoppingHref = firstProductSlug
    ? `/products#product-${firstProductAnchor}`
    : "/products";

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-white">Koszyk</h1>
          <p className="text-sm text-slate-300">Sprawdź produkty przed przejściem do płatności.</p>
        </div>
        <Link href={continueShoppingHref} className="text-sm text-primary hover:text-primary/80">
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