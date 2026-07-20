"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";

import { getCurrentCart, type Cart } from "@/features/cart/api";
import { CART_UPDATED_EVENT, type CartUpdatedDetail } from "@/lib/cart/events";
import { formatMoney } from "@/lib/format/money";
import { useI18n } from "@/lib/i18n/I18nProvider";

type Props = {
  showPreview?: boolean;
};

export function CartNavLink({ showPreview = true }: Props) {
  const {t} = useI18n();
  const pathname = usePathname();
  const [cart, setCart] = useState<Cart | null>(null);
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const qty = cart?.totalQuantity ?? 0;
  const previewItems = useMemo(() => (cart?.items ?? []).slice(0, 4), [cart?.items]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openPreview = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const closePreviewWithDelay = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpen(false), 180);
  };

  useEffect(() => {
    let cancelled = false;

    void getCurrentCart()
      .then((c) => {
        if (!cancelled) setCart(c);
      })
      .catch(() => {
        if (!cancelled) setCart(null);
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<CartUpdatedDetail>;
      if (typeof ce.detail?.totalQuantity === "number") {
        setCart((prev) => (prev ? { ...prev, totalQuantity: ce.detail.totalQuantity } : prev));
      }

      void getCurrentCart()
        .then((c) => setCart(c))
        .catch(() => setCart(null));
    };

    const onFocus = () => {
      void getCurrentCart()
        .then((c) => setCart(c))
        .catch(() => setCart(null));
    };

    window.addEventListener(CART_UPDATED_EVENT, handler);
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handler);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  return (
    <div
      className="relative"
      onMouseEnter={showPreview ? openPreview : undefined}
      onMouseLeave={showPreview ? closePreviewWithDelay : undefined}
    >
      <Link
        href="/cart"
        className="relative inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
      >
      <ShoppingBag className="h-4 w-4"/>
        <span>{t.common.cart}</span>

        <span className="relative inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-border bg-gold px-2 text-xs font-semibold text-gold-foreground shadow-soft">
          {qty}
        </span>
      </Link>

      {showPreview && (
        <>
          <div className={`absolute right-0 top-full z-40 h-3 w-[360px] ${open ? "block" : "hidden"}`} />
          <div
            className={`absolute right-0 top-full z-50 mt-3 hidden w-[360px] rounded-2xl border border-border bg-white p-4 shadow-xl transition-all duration-150 md:block ${
              open ? "visible translate-y-0 opacity-100" : "invisible translate-y-1 opacity-0"
            }`}
            onMouseEnter={openPreview}
            onMouseLeave={closePreviewWithDelay}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">{t.cart.title}</p>
              <span className="text-xs text-muted-foreground">{qty} {t.cart.itemsSuffix}</span>
            </div>

            {previewItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.cart.empty}</p>
            ) : (
              <div className="space-y-2">
                {previewItems.map((item) => {
                  const lineTotal = item.lineTotal ?? item.lineTotalSnapshot ?? 0;
                  return (
                    <div key={item.productVariantId} className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-2.5">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-white">
                        {item.mainImageUrl ? (
                          <Image
                            src={item.mainImageUrl}
                            alt={item.productName ?? t.common.product}
                            fill
                            unoptimized
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">{t.common.noImage}</div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {item.productSlug ? (
                          <Link href={`/products/${item.productSlug}`} className="line-clamp-1 text-sm font-medium text-foreground hover:underline">
                            {item.productName ?? t.common.product}
                          </Link>
                        ) : (
                          <div className="line-clamp-1 text-sm font-medium text-foreground">{item.productName ?? t.common.product}</div>
                        )}
                        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                          <span>{t.common.quantity} {item.quantity}</span>
                          <span className="font-semibold text-foreground">{formatMoney(lineTotal)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {cart && cart.items.length > previewItems.length && (
                  <p className="text-xs text-muted-foreground">+ {cart.items.length - previewItems.length} {t.cart.more}</p>
                )}
              </div>
            )}

            <div className="mt-4 border-t border-border pt-3">
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t.common.total}</span>
                <span className="font-semibold text-foreground">{formatMoney(cart?.total ?? 0)}</span>
              </div>

              <div className="flex gap-2">
                <Link href="/cart" className="flex-1 rounded-full border border-border px-3 py-2 text-center text-xs font-semibold text-foreground hover:bg-muted">
                  {t.cart.viewCart}
                </Link>
                <Link href="/checkout" className="flex-1 rounded-full bg-accent px-3 py-2 text-center text-xs font-semibold text-accent-foreground hover:bg-accent/90">
                  {t.cart.checkout}
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}