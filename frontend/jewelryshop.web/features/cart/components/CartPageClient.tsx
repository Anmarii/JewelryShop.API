"use client";

import Link from "next/link";

import { Card } from "@/components/ui/card";
import { CartAlert } from "@/features/cart/components/CartAlert";
import { CartEmptyState } from "@/features/cart/components/CartEmptyState";
import { CartItem } from "@/features/cart/components/CartItem";
import { CartSummary } from "@/features/cart/components/CartSummary";
import { useCart } from "@/features/cart/hooks/useCart";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function CartPageClient() {
  const { t } = useI18n();
  const { cart, validation, isLoading, message, issuesByVariant, updateQuantity, removeItem, checkout } = useCart();

  return (
   <section className="mx-auto w-full max-w-6xl space-y-8 px-6 py-12">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-amazon-hero shadow-soft">
        <div className="pointer-events-none absolute inset-0 bg-leaf-pattern bg-repeat opacity-50 [background-size:240px_240px]" />
        <div className="pointer-events-none absolute inset-0 bg-rain-sheen opacity-35 animate-rain-drift" />
        <div className="relative flex flex-wrap items-center justify-between gap-3 p-6 sm:p-7">
          <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">{t.cart.title}</h1>
          <Link href="/products" className="text-sm font-medium text-lime-700 hover:text-lime-800">
            + {t.cart.addMore}
          </Link>
        </div>
      </div>

      {message && <CartAlert message={message} />}

      {isLoading ? (
        <Card className="rounded-3xl border border-border bg-card p-8 text-muted-foreground shadow-card">{t.cart.loading}</Card>
      ) : !cart || cart.isEmpty ? (
        <CartEmptyState />
      ) : (
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-card">
          <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-60" />
          <div className="relative p-6 sm:p-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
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
          </div>
        </div>
      )}
    </section>
  );
}
