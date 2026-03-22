"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { getOrderById, getPublicOrderByToken, cancelPublicOrder, restoreCartFromPublicOrder } from "@/lib/api/orders";
import { normalizeOrderStatus } from "@/lib/orders/normalizeStatus";
import type { OrderDetailsDto } from "@/lib/api/orders";
import { ApiError } from "@/lib/api/client";
import { startPayment } from "@/lib/api/payments";

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("pl-PL", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function statusBadge(status: string) {
  if (status === "Paid") return "border-emerald-400/40 bg-emerald-500/15 text-emerald-100";
  if (status === "PendingPayment") return "border-slate-600 bg-slate-900/40 text-slate-200";
  if (status === "PaymentHold" || status === "ManualReview") return "border-amber-400/40 bg-amber-500/15 text-amber-100";
  if (status === "Cancelled") return "border-red-500/40 bg-red-500/15 text-red-100";
  if (status === "Shipped" || status === "Completed") return "border-indigo-400/40 bg-indigo-500/15 text-indigo-100";
  return "border-slate-600 bg-slate-900/40 text-slate-200";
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
  const resolvedToken = accessToken;
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const order = resolvedToken ? await getPublicOrderByToken(orderId, resolvedToken) : await getOrderById(orderId);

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
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-900/30 p-6 shadow-lg shadow-indigo-950/30">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-indigo-200">Szczegóły zamówienia</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Zamówienie</h1>
            <p className="mt-2 text-sm text-slate-300">
              ID: <span className="text-white">{orderId}</span>
            </p>
          </div>

          <div className={`rounded-2xl border px-4 py-2 text-sm ${statusBadge(normalizedStatus)}`}>
            Status: <span className="font-semibold">{normalizedStatus}</span>
          </div>
        </div>

        {resolvedToken && (
          <div className="mt-5 rounded-2xl border border-indigo-300/30 bg-indigo-400/10 p-4 text-sm text-indigo-50">
            <p className="font-medium">To jest podgląd zamówienia gościa.</p>
            <p className="mt-1 text-indigo-100/90">
              Możesz przypiąć to zamówienie do konta, aby mieć je zawsze w historii zamówień.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link href={registerHref} className="rounded-full border border-indigo-200/60 px-4 py-2 font-medium hover:bg-white/10">
                Ustaw hasło i przypnij zamówienie
              </Link>
              <Link href={loginHref} className="rounded-full border border-indigo-200/60 px-4 py-2 font-medium hover:bg-white/10">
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
          <div className="rounded-3xl border border-slate-700 bg-slate-900/55 p-6">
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
                <span>Produkty</span>
                <span className="text-white">{formatMoney(data.subtotalAmount, data.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dostawa</span>
                <span className="text-white">{formatMoney(data.shippingAmount, data.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kwota końcowa</span>
                <span className="text-white">{formatMoney(data.totalAmount, data.currency)}</span>
              </div>
<div className="flex justify-between">
                <span>Status płatności</span>
                <span className="text-white">{data.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Status realizacji</span>
                <span className="text-white">{data.fulfillmentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Sposób dostawy</span>
                <span className="text-white">{data.shippingMethodName ?? "-"}</span>
              </div>

              {!!data.createdAt && (
                <div className="flex justify-between">
                  <span>Utworzone</span>
                  <span className="text-white">{new Date(data.createdAt).toLocaleString("pl-PL")}</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-700 bg-slate-900/55 p-6">
            <h2 className="text-lg font-semibold text-white">Pozycje</h2>

            {data.items.length === 0 ? (
              <p className="mt-3 text-sm text-slate-300">Brak pozycji w zamówieniu.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.items.map((it, idx) => (
                  <div
                    key={it.id ?? `${it.productVariantId}-${idx}`}
                    className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex gap-3">
                        <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
                          {it.mainImageUrl ? (
                            <Image src={it.mainImageUrl} alt={it.productNameSnapshot ?? "Produkt"} fill unoptimized className="object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-slate-400">Brak zdjęcia</div>
                          )}
                        </div>
                        <div>
                        <div className="font-medium text-white">{it.productNameSnapshot}</div>
                          <div className="mt-1 text-xs text-slate-400">SKU: <span className="text-slate-200">{it.skuSnapshot}</span></div>
                          <div className="mt-1 text-xs text-slate-400">Wariant: <span className="text-slate-200">{it.variantAttributesSnapshot}</span></div>
                        </div>
                      </div>

                      <div className="text-sm text-slate-300">
                        <div>
                          Ilość: <span className="font-semibold text-white">{it.quantity}</span>
                        </div>
                        <div className="mt-1">
                          Cena: <span className="font-semibold text-white">{formatMoney(it.unitPriceSnapshot, data.currency)}</span>
                        </div>
                        <div className="mt-1">
                          Razem: <span className="font-semibold text-white">{formatMoney(it.lineTotalSnapshot, data.currency)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {resolvedToken && (
            <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6">
              <h2 className="text-lg font-semibold text-white">Akcje</h2>
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                {data.canRetryPayment && (
                  <button
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-100 disabled:opacity-50"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const p = await startPayment(orderId, "Stripe");
                        window.location.href = p.redirectUrl;
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Ponów płatność
                  </button>
                )}
                {data.canCancel && (
                  <button
                    className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-red-100 disabled:opacity-50"
                    disabled={busy}
                    onClick={async () => {
                      if (!resolvedToken) return;
                      setBusy(true);
                      try {
                        await cancelPublicOrder(orderId, resolvedToken);
                        window.location.reload();
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Anuluj zamówienie
                  </button>
                )}
                <button
                  className="rounded-xl border border-slate-600 px-3 py-2 text-slate-100 disabled:opacity-50"
                  disabled={busy}
                  onClick={async () => {
                    if (!resolvedToken) return;
                    setBusy(true);
                    try {
                      await restoreCartFromPublicOrder(orderId, resolvedToken);
                      window.location.href = "/cart";
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Wróć do koszyka
                </button>
              </div>
            </div>
          )}
        </>
      )}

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