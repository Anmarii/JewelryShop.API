"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api/client";

type OrderResponse = {
  id: string;
  status: string | number; // może być string (np. "Paid") albo number (np. 1)
};

function normalizeStatus(value: string | number): string {
  // jeśli backend zwraca stringa - super
  if (typeof value === "string") return value;

  // jeśli backend zwraca int enum - mapujemy wg Twojego OrderStatus
  const map: Record<number, string> = {
    0: "PendingPayment",
    1: "Paid",
    2: "Shipped",
    3: "Completed",
    4: "Cancelled",
    5: "PaymentHold",
    6: "ManualReview",
  };

  return map[value] ?? String(value);
}

function isFinalStatus(status: string) {
  // finalne = nie musimy już pollować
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
  // to są statusy, po których CHCEMY wyczyścić koszyk/cookie
  return status === "Paid" || status === "PaymentHold" || status === "ManualReview";
}

async function getOrder(orderId: string): Promise<OrderResponse> {
  return apiFetch<OrderResponse>(`/api/orders/${orderId}`, { method: "GET" });
}

export default function SuccessClient({ orderId }: { orderId: string }) {
  const router = useRouter();

  const [status, setStatus] = useState<string>("PendingPayment");
  const [error, setError] = useState<string | null>(null);

  // ✅ pilnujemy, żeby /api/carts/forget poleciało tylko raz
  const [didCleanup, setDidCleanup] = useState(false);

  // ✅ przechowujemy id timeoutu, żeby móc go anulować przy unmount
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    async function poll() {
      attempts++;

      // ✅ limit prób (2 min) – żeby nie mielić w nieskończoność, gdy webhook nie dojdzie
      if (attempts > 60) {
        setError("Webhook nie dotarł w czasie. Odśwież stronę lub spróbuj później.");
        return;
      }

      try {
        const order = await getOrder(orderId);
        if (cancelled) return;

        const raw = (order as any).status ?? (order as any).Status;
        const normalized = normalizeStatus(raw);

        setStatus(normalized);

        // ✅ KLUCZ: po finalnym statusie płatności czyścimy cookie koszyka
        // webhook NIE ma dostępu do przeglądarki -> cookie usuwa frontend
        if (!didCleanup && isPaymentFinal(normalized)) {
          setDidCleanup(true);

          // to tylko usuwa cookie cart_id (backend endpoint, który już masz)
          await apiFetch<void>("/api/carts/forget", { method: "POST" }).catch(() => {});

          // opcjonalnie: możesz przekierować na stronę zamówienia
          router.replace(`/orders/${orderId}`);
        }

        // ✅ polling kontynuujemy tylko jeśli status nie jest finalny
        if (!isFinalStatus(normalized)) {
          timeoutRef.current = window.setTimeout(poll, 2000);
        }
      } catch (e: any) {
        if (cancelled) return;
        setError(e?.message ?? "Błąd podczas sprawdzania statusu zamówienia.");
      }
    }

    poll();
    
    // ✅ cleanup: po wyjściu ze strony zatrzymaj polling
    return () => {
      cancelled = true;
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [orderId, didCleanup, router]);

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12 space-y-6">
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
      </div>

      {status === "Paid" && (
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-sm text-emerald-200">
          Płatność potwierdzona. Zamówienie zostało opłacone.
        </div>
      )}

      {status === "PaymentHold" && (
        <div className="rounded-3xl border border-yellow-500/30 bg-yellow-500/10 p-6 text-sm text-yellow-200">
          Płatność potwierdzona, ale brakuje stocku do finalizacji. Zamówienie wymaga ręcznej obsługi.
        </div>
      )}

      {status === "ManualReview" && (
        <div className="rounded-3xl border border-yellow-500/30 bg-yellow-500/10 p-6 text-sm text-yellow-200">
          Zamówienie oznaczone do ręcznej weryfikacji (np. nietypowy przypadek). Skontaktujemy się, jeśli będzie potrzeba.
        </div>
      )}

      {status === "Cancelled" && (
        <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-200">
          Zamówienie anulowane.
        </div>
      )}

      {status === "Shipped" && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-300">
          Zamówienie zostało wysłane.
        </div>
      )}

      {status === "Completed" && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-300">
          Zamówienie zakończone.
        </div>
      )}

      {status === "PendingPayment" && !error && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-300">
          Przetwarzamy płatność. Jeśli webhook jeszcze nie dotarł, status za chwilę się zaktualizuje.
        </div>
      )}

      <div className="flex gap-4 text-sm">
        <Link href="/products" className="text-slate-300 hover:text-white underline">
          Wróć do produktów
        </Link>
        <Link href="/cart" className="text-slate-300 hover:text-white underline">
          Koszyk
        </Link>
      </div>
    </section>
  );
}