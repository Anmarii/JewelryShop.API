"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api/client";
import { getPublicOrderByToken } from "@/lib/api/orders";
import { normalizeOrderStatus } from "@/lib/orders/normalizeStatus";

type OrderResponse = {
  id: string;
  status: string | number;
};

function isFinalStatus(status: string) {
  return (
    status === "Paid" ||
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

async function getOrder(orderId: string, accessToken?: string): Promise<OrderResponse> {
  if (accessToken) {
    return getPublicOrderByToken(orderId, accessToken);
  }

  return apiFetch<OrderResponse>(`/api/orders/${orderId}`, { method: "GET" });
}

export default function SuccessClient({
  orderId,
  accessToken,
}: {
  orderId: string;
  accessToken?: string;
}) {
  const router = useRouter();

  const [status, setStatus] = useState<string>("PendingPayment");
  const [error, setError] = useState<string | null>(null);
  const [didCleanup, setDidCleanup] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const orderHref = useMemo(() => {
    return `/orders/${orderId}${accessToken ? `?token=${encodeURIComponent(accessToken)}` : ""}`;
  }, [orderId, accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    window.localStorage.setItem(`guest_order_token_${orderId}`, accessToken);
  }, [orderId, accessToken]);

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
        const order = await getOrder(orderId, accessToken);
        if (cancelled) return;

        const normalized = normalizeOrderStatus(order.status);
        setStatus(normalized);

        if (!didCleanup && isPaymentFinal(normalized)) {
          setDidCleanup(true);
          await apiFetch<void>("/api/carts/forget", { method: "POST" }).catch(() => {});
          router.replace(orderHref);
          return;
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
  }, [orderId, didCleanup, router, accessToken, orderHref]);

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6 px-6 py-12">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
        <h1 className="text-3xl font-semibold text-white">Dziękujemy!</h1>
        <p className="mt-2 text-sm text-slate-300">
          Zamówienie: <span className="text-white">{orderId}</span>
        </p>

        {error ? (
          <p className="mt-4 text-sm text-red-200">{error}</p>
        ) : (
          <p className="mt-4 text-sm text-slate-300">
            Status: <span className="font-semibold text-white">{status}</span>
          </p>
        )}

        <div className="mt-5">
          <Link href={orderHref} className="text-sm text-primary underline hover:text-primary/80">
            Przejdź do podsumowania zamówienia
          </Link>
        </div>
      </div>

      <div className="flex gap-4 text-sm">
        <Link href="/products" className="text-slate-300 underline hover:text-white">
          Wróć do produktów
        </Link>
        <Link href="/account" className="text-slate-300 underline hover:text-white">
          Konto
        </Link>
      </div>
    </section>
  );
}