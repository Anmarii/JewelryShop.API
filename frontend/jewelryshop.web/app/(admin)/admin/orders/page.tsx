"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getAdminOrders } from "@/features/orders/api";
import type { AdminOrderListItemDto } from "@/features/orders/types";

const paymentOptions = ["", "Pending", "Authorized", "Paid", "Failed", "Refunded", "PartiallyRefunded"];
const fulfillmentOptions = ["", "Unfulfilled", "Processing", "Packed", "ReadyToShip", "Shipped", "Delivered", "Returned"];

function badgeClass(value: string) {
  if (value === "Paid" || value === "Delivered") return "bg-green-100 text-green-700";
  if (value === "Failed" || value === "Cancelled") return "bg-red-100 text-red-700";
  return "bg-zinc-100 text-zinc-700";
} 

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderListItemDto[]>([]);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [fulfillmentStatusFilter, setFulfillmentStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const result = await getAdminOrders(page, pageSize, paymentStatusFilter || undefined, fulfillmentStatusFilter || undefined);
        if (cancelled) return;

        setOrders(result.items ?? []);
        setTotalItems(result.totalItems ?? 0);
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof ApiError && e.status === 401) {
          setError("Brak autoryzacji administratora.");
        } else if (e instanceof ApiError && e.status === 403) {
          setError("To konto nie ma uprawnień administratora.");
        } else {
          setError(e instanceof Error ? e.message : "Nie udało się pobrać zamówień.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [fulfillmentStatusFilter, page, paymentStatusFilter]);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Zamówienia</h2>
            <p className="text-zinc-600">Wszystkie zamówienia klientów w jednym widoku.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700"
            >
              {paymentOptions.map((status) => (
                <option key={status || "all-payment"} value={status}>
                  {status || "Płatność: wszystkie"}
                </option>
              ))}
            </select>

        <select
              value={fulfillmentStatusFilter}
              onChange={(e) => {
                setFulfillmentStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700"
            >
              {fulfillmentOptions.map((status) => (
                <option key={status || "all-fulfillment"} value={status}>
                  {status || "Realizacja: wszystkie"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie zamówień…</Card>
      ) : error ? (
        <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</Card>
      ) : orders.length === 0 ? (
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Brak zamówień dla wybranego filtra.</Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
           <Card key={order.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="grid gap-3 md:grid-cols-[1.3fr_1fr_1fr_1fr_auto] md:items-center">
                <div>
                  <div className="font-semibold text-zinc-900">{order.orderNumber}</div>
                  <div className="text-xs text-zinc-500">{formatDate(order.createdAt)}</div>
                  <div className="text-xs text-zinc-500">{order.customerName || order.customerEmail}</div>
                </div>

                <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-medium ${badgeClass(order.paymentStatus)}`}>
                  {order.paymentStatus}
                </span>

              <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-medium ${badgeClass(order.fulfillmentStatus)}`}>
                  {order.fulfillmentStatus}
                </span>

             <div className="text-lg font-bold text-zinc-900">{formatMoney(order.totalAmount)}</div>

                <Link href={`/admin/orders/${order.id}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
                  Szczegóły →
                </Link>
              </div>
            </Card>
          ))}

          <Card className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-600">
                Strona {page} / {totalPages} • Łącznie zamówień: {totalItems}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Poprzednia
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Następna
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </section>
  );
}