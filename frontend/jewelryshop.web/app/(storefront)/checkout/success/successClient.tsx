"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { getPublicOrderByToken, type OrderDetailsDto } from "@/lib/api/orders";
import { normalizeOrderStatus } from "@/lib/orders/normalizeStatus";

function isFinalStatus(status: string) {
  return (
    status === "Paid" ||
    status === "Confirmed" ||
    status === "PaymentHold" ||
    status === "ManualReview" ||
    status === "Cancelled" ||
    status === "Completed" ||
    status === "Shipped"
  );
}

function isPaymentFinal(status: string) {
  return status === "Paid" || status === "PaymentHold" || status === "ManualReview";
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("pl-PL", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

async function getOrder(orderId: string, accessToken?: string): Promise<OrderDetailsDto> {
  if (accessToken) {
    return getPublicOrderByToken(orderId, accessToken);
  }

  return apiFetch<OrderDetailsDto>(`/api/orders/${orderId}`, { method: "GET" });
}

export default function SuccessClient({
  orderId,
  accessToken,
}: {
  orderId: string;
  accessToken?: string;
}) {
  const [status, setStatus] = useState<string>("PendingPayment");
  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [didCleanup, setDidCleanup] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const orderHref = useMemo(() => {
    return `/orders/${orderId}${accessToken ? `?token=${encodeURIComponent(accessToken)}` : ""}`;
  }, [orderId, accessToken]);

  const registerHref = useMemo(() => {
    const qs = new URLSearchParams();
    if (order?.customerEmail) qs.set("email", order.customerEmail);
    if (orderId) qs.set("orderId", orderId);
    if (accessToken) qs.set("token", accessToken);
    return `/set-password?${qs.toString()}`;
  }, [order?.customerEmail, orderId, accessToken]);

  const loginHref = useMemo(() => {
    const qs = new URLSearchParams();
    if (order?.customerEmail) qs.set("email", order.customerEmail);
    qs.set("redirect", orderHref);
    return `/account/login?${qs.toString()}`;
  }, [order?.customerEmail, orderHref]);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    async function poll() {
      attempts++;
      if (attempts > 60) {
        setError("Webhook nie dotarł w czasie. Możesz już otworzyć podsumowanie zamówienia poniżej.");
        return;
      }

      try {
        const loadedOrder = await getOrder(orderId, accessToken);
        if (cancelled) return;

        setOrder(loadedOrder);

        const normalized = normalizeOrderStatus(loadedOrder.status);
        setStatus(normalized);

        if (!didCleanup && isPaymentFinal(normalized)) {
          setDidCleanup(true);
          await apiFetch<void>("/api/carts/forget", { method: "POST" }).catch(() => {});
        }

        if (!isFinalStatus(normalized)) {
          timeoutRef.current = window.setTimeout(poll, 2000);
        }
      } catch (e: unknown) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Błąd podczas sprawdzania statusu zamówienia.");
      }
    }

    void poll();

    return () => {
      cancelled = true;
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [orderId, didCleanup, accessToken]);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6 px-6 py-12">
      <div className="rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">Płatność zakończona</p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-900">Dziękujemy za zakupy 💍</h1>
        <p className="mt-3 text-sm text-zinc-700">
          Zamówienie zostało poprawnie zapisane. Tutaj od razu widzisz podsumowanie oraz najważniejsze kolejne kroki.
        </p>
        <p className="mt-3 text-sm text-zinc-600">
          Numer zamówienia: <span className="font-semibold text-zinc-900">{orderId}</span>
        </p>

        {error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : (
          <p className="mt-4 text-sm text-zinc-600">
            Aktualny status: <span className="font-semibold text-zinc-900">{status}</span>
          </p>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href={orderHref} className="rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800">
            Zobacz stronę zamówienia
          </Link>
          <Link href={registerHref} className="rounded-xl border border-zinc-300 px-4 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-50">
            Utwórz konto
          </Link>
          <Link href={loginHref} className="rounded-xl border border-zinc-300 px-4 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-50">
            Zaloguj się
          </Link>
          <a
            href={`mailto:kontakt@jewelryshop.pl?subject=${encodeURIComponent(`Pytanie dot. zamówienia ${orderId}`)}`}
            className="rounded-xl border border-slate-300/50 px-4 py-3 text-sm font-semibold text-white hover:border-white"
          >
            Napisz wiadomość
          </a>
        </div>
      </div>

      {order && (
        <>
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-zinc-900">Podsumowanie zamówienia</h2>
            <div className="mt-4 grid gap-3 text-sm text-zinc-600 sm:grid-cols-2">
              <p>
                Ilość produktów: <span className="font-semibold text-zinc-900">{order.totalQuantity}</span>
              </p>
              <p>
                Wartość zamówienia: <span className="font-semibold text-zinc-900">{formatMoney(order.totalAmount, order.currency)}</span>
              </p>
              <p>
                Dostawa: <span className="font-semibold text-zinc-900">{formatMoney(order.shippingAmount, order.currency)}</span>
              </p>
              <p>
                Utworzone: <span className="font-semibold text-zinc-900">{new Date(order.createdAt).toLocaleString("pl-PL")}</span>
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-zinc-900">Pozycje w zamówieniu</h2>
            <div className="mt-4 space-y-3">
              {order.items.map((item, idx) => (
                <div key={item.id ?? `${item.productVariantId}-${idx}`} className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4">
                  {item.mainImageUrl ? (
                    <Image
                      src={item.mainImageUrl}
                      alt={item.productNameSnapshot ?? "Produkt"}
                      className="h-16 w-16 rounded-xl border border-zinc-200 object-cover"
                      width={64}
                      height={64}
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
                      brak zdjęcia
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-zinc-900">{item.productNameSnapshot ?? "Produkt"}</p>
                    <p className="mt-1 text-xs text-zinc-500">{item.variantAttributesSnapshot ?? "Wariant standard"}</p>
                  </div>

                  <div className="text-right text-sm text-zinc-600">
                    <p>Ilość: <span className="font-semibold text-zinc-900">{item.quantity}</span></p>
                    <p className="mt-1">{formatMoney(item.lineTotalSnapshot, order.currency)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}