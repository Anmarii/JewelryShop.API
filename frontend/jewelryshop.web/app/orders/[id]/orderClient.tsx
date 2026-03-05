"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getOrderById, getPublicOrderByToken } from "@/lib/api/orders";
import { normalizeOrderStatus } from "@/lib/orders/normalizeStatus";
import type { OrderDetailsDto } from "@/lib/api/orders";
import { ApiError } from "@/lib/api/client";

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("pl-PL", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function statusBadge(status: string) {
  if (status === "Paid") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-200";
  if (status === "PendingPayment") return "border-slate-700 bg-slate-900/40 text-slate-200";
  if (status === "PaymentHold" || status === "ManualReview") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-200";
  if (status === "Cancelled") return "border-red-500/30 bg-red-500/10 text-red-200";
  if (status === "Shipped" || status === "Completed") return "border-slate-700 bg-slate-900/40 text-slate-200";
  return "border-slate-700 bg-slate-900/40 text-slate-200";
}

export default function OrderClient({
  orderId,
  accessToken,
}: {
  orderId: string;
  accessToken?: string;
}) {
  const [data, setData] = useState<OrderDetailsDto | null>(null);
  const [normalizedStatus, setNormalizedStatus] = useState<string>("PendingPayment");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const resolvedToken = accessToken;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        
        const order = resolvedToken
          ? await getPublicOrderByToken(orderId, resolvedToken)
          : await getOrderById(orderId);

        if (cancelled) return;

        setData(order);
        
        const raw = (order as { status?: string | number }).status;
        setNormalizedStatus(normalizeOrderStatus(raw ?? "PendingPayment"));
      } catch (e: unknown) {
        if (cancelled) return;
        

        if (!resolvedToken && e instanceof ApiError && e.status === 401) {
          const redirect = encodeURIComponent(`/orders/${orderId}`);
          window.location.href = `/account/login?redirect=${redirect}`;
          return;
        }

        setError(e instanceof Error ? e.message : "Nie udało się pobrać zamówienia.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }


    void load();
    return () => {
      cancelled = true;
    };

  }, [orderId, resolvedToken]);

  const registerHref = useMemo(() => {
    const qs = new URLSearchParams();
    if (data?.customerEmail) qs.set("email", data.customerEmail);
    if (orderId) qs.set("orderId", orderId);
    if (resolvedToken) qs.set("token", resolvedToken);
    return `/set-password?${qs.toString()}`;
  }, [data?.customerEmail, orderId, resolvedToken]);

  const loginHref = useMemo(() => {
    const qs = new URLSearchParams();
    if (data?.customerEmail) qs.set("email", data.customerEmail);
    qs.set("redirect", `/orders/${orderId}${resolvedToken ? `?token=${encodeURIComponent(resolvedToken)}` : ""}`);
    return `/account/login?${qs.toString()}`;
  }, [data?.customerEmail, orderId, resolvedToken]);

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6 px-6 py-12">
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

        {resolvedToken && (
          <div className="mt-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-sm text-indigo-100">
            To jest podgląd zamówienia gościa. Dla stałego dostępu do historii zamówień:
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={registerHref} className="underline hover:text-white">
                Ustaw hasło i przypnij zamówienie do konta
              </Link>
              <Link href={loginHref} className="underline hover:text-white">
                Zaloguj się
              </Link>
            </div>
          </div>
        )}

        {loading && <p className="mt-4 text-sm text-slate-300">Ładuję szczegóły zamówienia…</p>}

        {error && (
          <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            <p>{error}</p>
           
            <div className="mt-3 flex flex-wrap gap-3">
              <button className="text-slate-100 underline" onClick={() => window.location.reload()}>
                Spróbuj ponownie
              </button>
              <Link href="/orders/guest" className="text-slate-100 underline">
                Mam token do zamówienia gościa
              </Link>
            </div>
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
                  <div key={it.id ?? `${it.productVariantId}-${idx}`} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                       
                        <div className="font-medium text-white">{it.productNameSnapshot}</div>
                        <div className="mt-1 text-xs text-slate-400">SKU: <span className="text-slate-200">{it.skuSnapshot}</span></div>
                        <div className="mt-1 text-xs text-slate-400">Wariant: <span className="text-slate-200">{it.variantAttributesSnapshot}</span></div>
                      </div>

                      <div className="text-sm text-slate-300">
                        
                        <div>Ilość: <span className="font-semibold text-white">{it.quantity}</span></div>
                        <div className="mt-1">Cena: <span className="font-semibold text-white">{formatMoney(it.unitPriceSnapshot, data.currency)}</span></div>
                        <div className="mt-1">Razem: <span className="font-semibold text-white">{formatMoney(it.lineTotalSnapshot, data.currency)}</span></div>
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
        
        <Link href="/products" className="text-slate-300 underline hover:text-white">Wróć do produktów</Link>
        <Link href="/account" className="text-slate-300 underline hover:text-white">Konto</Link>
      </div>
    </section>
  );
}