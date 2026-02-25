"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getCurrentCart } from "@/lib/api/carts";
import { CART_UPDATED_EVENT, type CartUpdatedDetail } from "@/lib/cart/events";

export function CartNavLink() {
  const [qty, setQty] = useState<number>(0);

  async function refreshFromApi() {
    try {
      const cart = await getCurrentCart();
      setQty(cart.totalQuantity ?? 0);
    } catch {
      setQty(0);
    }
  }

  useEffect(() => {
    refreshFromApi();

    const handler = (e: Event) => {
      const ce = e as CustomEvent<CartUpdatedDetail>;
      if (typeof ce.detail?.totalQuantity === "number") setQty(ce.detail.totalQuantity);
      else refreshFromApi();
    };

    window.addEventListener(CART_UPDATED_EVENT, handler);
    return () => window.removeEventListener(CART_UPDATED_EVENT, handler);
  }, []);

  return (
    <Link
      href="/cart"
      className="group relative inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
    >
      <span>Koszyk</span>

      <span className="relative inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-border bg-gold px-2 text-xs font-semibold text-gold-foreground shadow-soft">
        {qty}

        {/* subtelny “glow” przy hover */}
        <span className="pointer-events-none absolute inset-0 -z-10 rounded-full opacity-0 blur-md transition-opacity group-hover:opacity-100 bg-[rgba(16,185,129,0.25)]" />
      </span>
    </Link>
  );
}