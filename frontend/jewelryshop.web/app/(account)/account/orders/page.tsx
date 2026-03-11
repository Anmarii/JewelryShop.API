"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { cancelOrder, getOrders, retryOrderPayment, type MyOrderListItemDto } from "@/lib/api/orders";
import { ApiError } from "@/lib/api/client";

export default function OrdersPage() {
  const [items, setItems] = useState<MyOrderListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const loginHref = useMemo(() => `/account/login?redirect=${encodeURIComponent("/account/orders")}`, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const result = await getOrders(1, 20);
        if (cancelled) return;
        setItems(result.items ?? []);
        setIsUnauthorized(false);
      } catch (e: unknown) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) {
          setIsUnauthorized(true);
        } else {
          setError(e instanceof Error ? e.message : "Nie udało się pobrać listy zamówień.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onRetryPayment(orderId: string) {
    setBusyOrderId(orderId);
    setError(null);
    try {
      const payment = await retryOrderPayment(orderId, "Stripe");
      window.location.href = payment.redirectUrl;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się rozpocząć płatności.");
      setBusyOrderId(null);
    }
  }

  async function onCancelOrder(orderId: string) {
    setBusyOrderId(orderId);
    setError(null);

    try {
      await cancelOrder(orderId);
      const refreshed = await getOrders(1, 20);
      setItems(refreshed.items ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się anulować zamówienia.");
    } finally {
      setBusyOrderId(null);
    }
  }

  if (loading) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie zamówień…</Card>;

  if (isUnauthorized) {
    return (
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-700">
        <p>Aby zobaczyć zamówienia, zaloguj się.</p>
        <Link href={loginHref} className="mt-2 inline-block text-lime-700 hover:text-lime-800">Przejdź do logowania →</Link>
      </Card>
    );
  }

  if (error) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</Card>;

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-4xl font-bold text-zinc-900">Moje zamówienia</h1>
        <p className="mt-1 text-zinc-600">Przejrzysta historia z szybkim dostępem do szczegółów i akcji.</p>
      </Card>

      {items.length === 0 ? (
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Nie masz jeszcze żadnych zamówień.</Card>
      ) : (
        <div className="space-y-4">
          {items.map((order) => (
            <Card key={order.id} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-center">
                <div>
                  <p className="font-semibold text-zinc-900">{order.orderNumber}</p>
                  <p className="text-sm text-zinc-500">{formatDate(order.createdAt)}</p>
                </div>

                <p className="text-sm text-zinc-700">{order.paymentStatus} / {order.fulfillmentStatus}</p>
                <p className="text-lg font-bold text-zinc-900">{formatMoney(order.totalAmount)}</p>

                <Link href={`/account/orders/${order.id}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
                  Szczegóły
                </Link>
              </div>

              {(order.canRetryPayment || order.canCancel) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {order.canRetryPayment && <Button size="sm" onClick={() => onRetryPayment(order.id)} disabled={busyOrderId === order.id}>Ponów płatność</Button>}
                  {order.canCancel && <Button size="sm" variant="secondary" onClick={() => onCancelOrder(order.id)} disabled={busyOrderId === order.id}>Anuluj</Button>}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}