"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getOrderById, getPublicOrderByToken, cancelPublicOrder, restoreCartFromPublicOrder } from "@/features/orders/api";
import { normalizeOrderStatus } from "@/lib/orders/normalizeStatus";
import type { OrderDetailsDto } from "@/features/orders/types.ts";
import { ApiError } from "@/lib/api/client";
import { startPayment } from "@/features/payments/api";

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("pl-PL", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function statusBadge(status: string) {
  if (status === "Paid") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "PendingPayment") return "border-zinc-200 bg-zinc-100 text-zinc-700";
  if (status === "PaymentHold" || status === "ManualReview") return "border-amber-200 bg-amber-50 text-amber-700";
  if (status === "Cancelled") return "border-red-200 bg-red-50 text-red-700";
  if (status === "Shipped" || status === "Completed") return "border-indigo-200 bg-indigo-50 text-indigo-700";
  return "border-zinc-200 bg-zinc-100 text-zinc-700";
}

function isPaymentClosed(paymentStatus:string){
  return paymentStatus ==="Paid" || paymentStatus ==="PaymentHold" || paymentStatus === "ManualReview";
}
export default function OrderClient({
  orderId,
  accessToken,
}: {
  orderId: string;
  accessToken?: string;
}) {
  const router = useRouter();
  const [data, setData] = useState<OrderDetailsDto | null>(null);
  const [normalizedStatus, setNormalizedStatus] = useState<string>("PendingPayment");
  const resolvedToken = accessToken;
  const [busy, setBusy] = useState(false);
  const [restoringCart, setRestoringCart] = useState(false);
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
          router.replace(`/account/login?redirect=${redirect}`);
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
  }, [orderId, resolvedToken, router]);

  const registerParams = new URLSearchParams();
  if (data?.customerEmail) registerParams.set("email", data.customerEmail);
  if (orderId) registerParams.set("orderId", orderId);
  if (resolvedToken) registerParams.set("token", resolvedToken);
  const registerHref = `/set-password?${registerParams.toString()}`;

  const loginParams = new URLSearchParams();
  if (data?.customerEmail) loginParams.set("email", data.customerEmail);
  loginParams.set("redirect", `/orders/${orderId}${resolvedToken ? `?token=${encodeURIComponent(resolvedToken)}` : ""}`);
  const loginHref = `/account/login?${loginParams.toString()}`;

  return (
     <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Szczegóły zamówienia</p>
            <h1 className="mt-2 text-4xl font-bold text-zinc-900">Zamówienie</h1>
            <p className="mt-2 text-sm text-zinc-600">
              ID: <span className="text-zinc-900">{orderId}</span>
            </p>
          </div>

          <div className={`rounded-2xl border px-4 py-2 text-sm ${statusBadge(normalizedStatus)}`}>
            Status: <span className="font-semibold">{normalizedStatus}</span>
          </div>
        </div>

        {resolvedToken && (
          <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900">
            <p className="font-medium">To jest podgląd zamówienia .</p>
            <p className="mt-1 text-violet-800">
              Możesz przejść do swojego konta, aby mieć łatwy dostęp do zarządzania swoim zamówieniem oraz zwrotami .
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link href={registerHref} className="rounded-full border border-violet-300 px-4 py-2 font-medium hover:bg-violet-100">
                Ustaw hasło i przypnij zamówienie
              </Link>
              <Link href={loginHref} className="rounded-full border border-violet-300 px-4 py-2 font-medium hover:bg-violet-100">
                Zaloguj się
              </Link>
            </div>
          </div>
        )}

        {loading && <p className="mt-4 text-sm text-zinc-600">Ładuję szczegóły zamówienia…</p>}

        {error && (
          <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            <p>{error}</p>

            <div className="mt-3 flex flex-wrap gap-3">
              <button className="underline" onClick={() => window.location.reload()}>
                Spróbuj ponownie
              </button>
               <Link href="/orders/guest" className="underline">
                Mam token do zamówienia gościa
              </Link>
            </div>
          </div>
        )}
      </div>

      {!loading && !error && data && (
        <>
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-zinc-900">Podsumowanie</h2>
            <div className="mt-3 grid gap-2 text-sm text-zinc-700">
              <div className="flex justify-between">
                <span>Waluta</span>
                <span className="text-zinc-900">{data.currency}</span>
              </div>
              <div className="flex justify-between">
                <span>Suma ilości</span>
                <span className="text-zinc-900">{data.totalQuantity}</span>
              </div>
              <div className="flex justify-between">
                <span>Produkty</span>
                <span className="text-zinc-900">{formatMoney(data.subtotalAmount, data.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dostawa</span>
                <span className="text-zinc-900">{formatMoney(data.shippingAmount, data.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kwota końcowa</span>
                <span className="text-zinc-900">{formatMoney(data.totalAmount, data.currency)}</span>
              </div>
<div className="flex justify-between">
                <span>Status płatności</span>
                <span className="text-zinc-900">{data.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Status realizacji</span>
                <span className="text-zinc-900">{data.fulfillmentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Sposób dostawy</span>
                <span className="text-zinc-900">{data.shippingMethodName ?? "-"}</span>
              </div>

              {!!data.createdAt && (
                <div className="flex justify-between">
                  <span>Utworzone</span>
                  <span className="text-zinc-900">{new Date(data.createdAt).toLocaleString("pl-PL")}</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-zinc-900">Pozycje</h2>

            {data.items.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-600">Brak pozycji w zamówieniu.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.items.map((it, idx) => (
                  <div
                    key={it.id ?? `${it.productVariantId}-${idx}`}
                    className="rounded-2xl border border-zinc-200 bg-white p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex gap-3">
                        <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                          {it.mainImageUrl ? (
                            <Image src={it.mainImageUrl} alt={it.productNameSnapshot ?? "Produkt"} fill unoptimized className="object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-zinc-500">Brak zdjęcia</div>
                          )}
                        </div>
                        <div>
                         <div className="font-medium text-zinc-900">{it.productNameSnapshot}</div>
                          <div className="mt-1 text-xs text-zinc-500">SKU: <span className="text-zinc-700">{it.skuSnapshot}</span></div>
                          <div className="mt-1 text-xs text-zinc-500">Wariant: <span className="text-zinc-700">{it.variantAttributesSnapshot}</span></div>
                        </div>
                      </div>

                      <div className="text-sm text-zinc-700">
                        <div>
                          Ilość: <span className="font-semibold text-zinc-900">{it.quantity}</span>
                        </div>
                        <div className="mt-1">
                          Cena: <span className="font-semibold text-zinc-900">{formatMoney(it.unitPriceSnapshot, data.currency)}</span>
                        </div>
                        <div className="mt-1">
                          Razem: <span className="font-semibold text-zinc-900">{formatMoney(it.lineTotalSnapshot, data.currency)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {resolvedToken && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-zinc-900">Akcje</h2>
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                {data.canRetryPayment && (
                  <button
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700 disabled:opacity-50"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const p = await startPayment(orderId, "Stripe");
                        window.location.assign(p.redirectUrl);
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
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700 disabled:opacity-50"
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
              {!isPaymentClosed(data.paymentStatus) && (
                  <button
                    type="button"
                    disabled={busy || restoringCart}
                    onClick={async () => {
                      if (!resolvedToken) return;
                      setRestoringCart(true);
                      try {
                        await restoreCartFromPublicOrder(orderId, resolvedToken);
                        router.push("/cart");
                        router.refresh();
                      } finally {
                        setRestoringCart(false);
                      }
                    }}
                    className="rounded-xl border border-slate-600 px-3 py-2 text-slate-100"
                  >
                    {restoringCart ? "Przywracanie koszyka..." : "Wróć do koszyka tego zamówienia"}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <div className="flex gap-4 text-sm">
        <Link href="/products" className="text-zinc-700 underline hover:text-zinc-900">
          Wróć do produktów
        </Link>
        <Link href="/account" className="text-zinc-700 underline hover:text-zinc-900">
          Konto
        </Link>
      </div>
    </section>
  );
}