"use client";

import Link from "next/link";

import { Card } from "@/components/ui/card";
import { CartAlert } from "@/features/cart/components/CartAlert";
import { CartEmptyState } from "@/features/cart/components/CartEmptyState";
import { CartItem } from "@/features/cart/components/CartItem";
import { CartSummary } from "@/features/cart/components/CartSummary";
import { useCart } from "@/features/cart/hooks/useCart";

export function CartPageClient() {
  const { cart, validation, isLoading, message, issuesByVariant, updateQuantity, removeItem, checkout } = useCart();

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-bold text-zinc-900">Twój koszyk</h1>
          <Link href="/products" className="text-sm font-medium text-lime-700 hover:text-lime-800">
            + Dodaj więcej produktów
          </Link>
        </div>
      </Card>

      {message && <CartAlert message={message} />}

      {isLoading ? (
        <Card className="rounded-2xl border border-zinc-200 bg-white p-8 text-zinc-600">Ładowanie koszyka...</Card>
      ) : !cart || cart.isEmpty ? (
        <CartEmptyState />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-4">
            {cart.items.map((item) => (
              <CartItem
                key={item.productVariantId}
                item={item}
                issues={issuesByVariant.get(item.productVariantId) ?? []}
                onQuantityChange={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </div>

          <CartSummary cart={cart} validation={validation} onCheckout={checkout} />
        </div>
      )}
    </section>
  );
}
