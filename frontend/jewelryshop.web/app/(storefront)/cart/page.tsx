import Link from "next/link";

import { CartItem } from "@/components/cart/CartItem";
import { CartSummary } from "@/components/cart/CartSummary";
import type { Cart } from "@/lib/api/carts";

const demoCart: Cart = {
  id: "demo",
  items: [
    {
      productVariantId: "demo-1",
      sku: "BR-2025-GLD",
      quantity: 1,
      unitPrice: 349,
      lineTotal: 349,
    },
    {
      productVariantId: "demo-2",
      sku: "RG-2025-SLV",
      quantity: 2,
      unitPrice: 219,
      lineTotal: 438,
    },
  ],
  total: 787,
  totalQuantity: 3,
};

export default function CartPage() {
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

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {demoCart.items.map((item) => (
            <CartItem key={item.productVariantId} item={item} />
          ))}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400">
            Podłącz API koszyka, aby synchronizować produkty klientów z backendem.
          </div>
        </div>
        <CartSummary cart={demoCart} />
      </div>
    </section>
  );
}