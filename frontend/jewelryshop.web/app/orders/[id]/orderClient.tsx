"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getOrderById } from "@/lib/api/orders";
import type { OrderDetailsDto } from "@/lib/api/orders.ts";

function normalizeStatus(value: string | number): string {
  if (typeof value === "string") return value;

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

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function statusBadge(status: string) {
  // tylko klasy tailwind – bez “kolorów na sztywno” możesz zostawić neutralnie,
  // ale dla czytelności daję lekkie rozróżnienie
  if (status === "Paid") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-200";
  if (status === "PendingPayment") return "border-slate-700 bg-slate-900/40 text-slate-200";
  if (status === "PaymentHold" || status === "ManualReview")
    return "border-yellow-500/30 bg-yellow-500/10 text-yellow-200";
  if (status === "Cancelled") return "border-red-500/30 bg-red-500/10 text-red-200";
  if (status === "Shipped" || status === "Completed")
    return "border-slate-700 bg-slate-900/40 text-slate-200";

  return "border-slate-700 bg-slate-900/40 text-slate-200";
}

export default function OrderClient({ orderId }: { orderId: string }) {
  const [data, setData] = useState<OrderDetailsDto | null>(null);
  const [normalizedStatus, setNormalizedStatus] = useState<string>("PendingPayment");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const order = await getOrderById(orderId);
        if (cancelled) return;

        setData(order);
        const raw = (order as any).status ?? (order as any).Status;
        setNormalizedStatus(normalizeStatus(raw));
      } catch (e: any) {
        if (cancelled) return;
        setError(e?.message ?? "Nie udało się pobrać zamówienia.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12 space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Zamówienie</h1>
            <p className="mt-1 text-sm text-slate-300">
              ID: <span className="text-white">{orderId}</span>
            </p>
          </div>

          <div className={`rounded-2xl border px-4 py-2 text-sm ${statusBadge(normalizedStatus)}`}>
            Status: <span className="font-semibold">{normalizedStatus}</span>
          </div>
        </div>

        {loading && <p className="mt-4 text-sm text-slate-300">Ładuję szczegóły zamówienia…</p>}

        {error && (
          <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            <p>{error}</p>
            <button
              className="mt-3 underline text-slate-100"
              onClick={() => {
                // szybki reload
                setData(null);
                setError(null);
                setLoading(true);
                // trigger useEffect przez “mikro” zmianę? prościej: window.location.reload
                window.location.reload();
              }}
            >
              Spróbuj ponownie
            </button>
          </div>
        )}
      </div>

      {!loading && !error && data && (
        <>
          <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6">
            <h2 className="text-lg font-semibold text-white">Podsumowanie</h2>
            <div className="mt-3 grid gap-2 text-sm text-slate-300">
              <div className="flex justify-between">
                <span>Waluta</span>
                <span className="text-white">{data.currency}</span>
              </div>
              <div className="flex justify-between">
                <span>Suma ilości</span>
                <span className="text-white">{data.totalQuantity}</span>
              </div>
              <div className="flex justify-between">
                <span>Kwota</span>
                <span className="text-white">{formatMoney(data.totalAmount, data.currency)}</span>
              </div>

              {!!data.createdAt && (
                <div className="flex justify-between">
                  <span>Utworzone</span>
                  <span className="text-white">{new Date(data.createdAt).toLocaleString("pl-PL")}</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6">
            <h2 className="text-lg font-semibold text-white">Pozycje</h2>

            {data.items.length === 0 ? (
              <p className="mt-3 text-sm text-slate-300">Brak pozycji w zamówieniu.</p>
            ) : (
              <div className="mt-4 space-y-3">
               {data.items.map((it, idx) => (
  <div
    key={it.id ?? `${it.productVariantId}-${idx}`}
    className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="text-white font-medium">{it.productNameSnapshot}</div>
                        <div className="mt-1 text-xs text-slate-400">
                          SKU: <span className="text-slate-200">{it.skuSnapshot}</span>
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          Wariant: <span className="text-slate-200">{it.variantAttributesSnapshot}</span>
                        </div>
                      </div>

                      <div className="text-sm text-slate-300">
                        <div>
                          Ilość: <span className="text-white font-semibold">{it.quantity}</span>
                        </div>
                        <div className="mt-1">
                          Cena:{" "}
                          <span className="text-white font-semibold">
                            {formatMoney(it.unitPriceSnapshot, data.currency)}
                          </span>
                        </div>
                        <div className="mt-1">
                          Razem:{" "}
                          <span className="text-white font-semibold">
                            {formatMoney(it.lineTotalSnapshot, data.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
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