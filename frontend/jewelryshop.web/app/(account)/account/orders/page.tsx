"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import {
  cancelOrder,
  getOrders,
  retryOrderPayment,
  type MyOrderListItemDto,
} from "@/lib/api/orders";
import { ApiError } from "@/lib/api/client";

export default function OrdersPage() {
  const [items, setItems] = useState<MyOrderListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const loginHref = useMemo(
    () => `/account/login?redirect=${encodeURIComponent("/account/orders")}`,
    [],
  );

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
          setError(
            e instanceof Error
              ? e.message
              : "Nie udało się pobrać listy zamówień.",
          );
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
      setError(
        e instanceof Error
          ? e.message
          : "Nie udało się rozpocząć płatności.",
      );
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
      setError(
        e instanceof Error
          ? e.message
          : "Nie udało się anulować zamówienia.",
      );
    } finally {
      setBusyOrderId(null);
    }
  }

  if (loading) {
    return <Card className="p-6 text-sm text-slate-300">Ładowanie zamówień…</Card>;
  }

  if (isUnauthorized) {
    return (
      <Card className="space-y-3 p-6 text-sm text-slate-300">
        <p>Aby zobaczyć swoje zamówienia, zaloguj się na konto klienta.</p>
        <Link href={loginHref} className="text-primary hover:text-primary/80">
          Przejdź do logowania →
        </Link>
      </Card>
    );
  }

  if (error) {
    return <Card className="p-6 text-sm text-red-200">{error}</Card>;
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Twoje zamówienia</h1>
        <p className="text-sm text-slate-300">
          Monitoruj status i szczegóły zamówień.
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="p-6 text-sm text-slate-300">
          Nie masz jeszcze żadnych zamówień.
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((order) => (
            <Card key={order.id} className="flex flex-col gap-3 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {order.orderNumber}
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatDate(order.createdAt)}
                  </div>
                </div>

                <div className="text-sm text-slate-300">
                  {order.paymentStatus} / {order.fulfillmentStatus}
                </div>

                <div className="text-sm font-semibold text-primary">
                  {formatMoney(order.totalAmount)}
                </div>

                <Link
                  href={`/account/orders/${order.id}`}
                  className="text-xs text-slate-300 hover:text-white"
                >
                  Szczegóły →
                </Link>
              </div>

              {(order.canRetryPayment || order.canCancel) && (
                <div className="flex flex-wrap gap-2">
                  {order.canRetryPayment && (
                    <Button
                      size="sm"
                      onClick={() => onRetryPayment(order.id)}
                      disabled={busyOrderId === order.id}
                    >
                      Ponów płatność
                    </Button>
                  )}

                  {order.canCancel && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onCancelOrder(order.id)}
                      disabled={busyOrderId === order.id}
                    >
                      Anuluj zamówienie
                    </Button>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}