"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getCart } from "@/lib/api/carts";
import { CART_UPDATED_EVENT, type CartUpdatedDetail } from "@/lib/cart/events";
import { getCartId } from "@/lib/cart/storage";

function CartIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M2.5 3.5h2.2l2.2 10.2h10.1l2.2-7.2H6.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="19" r="1.5" />
      <circle cx="17" cy="19" r="1.5" />
    </svg>
  );
}

export function CartNavLink() {
  const [totalQuantity, setTotalQuantity] = useState(0);

  useEffect(() => {
    let active = true;

    async function refreshQuantity() {
      const cartId = getCartId();
      if (!cartId) {
        setTotalQuantity(0);
        return;
      }

      try {
        const cart = await getCart(cartId);
        if (active) setTotalQuantity(cart.totalQuantity);
      } catch {
        if (active) setTotalQuantity(0);
      }
    }

    void refreshQuantity();

    const onCartUpdated = (event: Event) => {
      const cartEvent = event as CustomEvent<CartUpdatedDetail>;
      setTotalQuantity(cartEvent.detail?.totalQuantity ?? 0);
    };

    window.addEventListener(CART_UPDATED_EVENT, onCartUpdated);

    return () => {
      active = false;
      window.removeEventListener(CART_UPDATED_EVENT, onCartUpdated);
    };
  }, []);

  return (
    <Link href="/cart" className="inline-flex items-center gap-2 hover:text-white">
      <CartIcon />
      <span>Koszyk</span>
      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary/20 px-1.5 text-[11px] text-primary">
        {totalQuantity}
      </span>
    </Link>
  );
}