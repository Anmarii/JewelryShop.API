"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getAdminOrders, type AdminOrderListItemDto } from "@/lib/api/orders";

const statusOptions = ["", "PendingPayment", "Paid", "Shipped", "Completed", "Cancelled", "PaymentHold", "ManualReview"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderListItemDto[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const result = await getAdminOrders(1, 50, statusFilter || undefined);
        if (cancelled) return;

        setOrders(result.items ?? []);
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
  }, [statusFilter]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Zamówienia</h2>
          <p className="text-sm text-slate-300">Monitoruj i obsługuj realizację zamówień klientów.</p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-xs text-slate-400">
            Filtr statusu
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
          >
            {statusOptions.map((status) => (
              <option key={status || "all"} value={status}>
                {status || "Wszystkie"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Card className="p-6 text-sm text-slate-300">Ładowanie zamówień…</Card>
      ) : error ? (
        <Card className="p-6 text-sm text-red-200">{error}</Card>
      ) : orders.length === 0 ? (
        <Card className="p-6 text-sm text-slate-300">Brak zamówień dla wybranego filtra.</Card>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <Card key={order.id} className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-white">{order.id}</p>
                <p className="text-xs text-slate-400">{order.customerName || order.customerEmail}</p>
                <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
              </div>

              <p className="text-sm text-slate-300">{order.status}</p>
              <p className="text-sm font-semibold text-primary">{formatMoney(order.totalAmount)}</p>

              <Button asChild variant="secondary">
                <Link href={`/admin/orders/${order.id}`}>Obsłuż zamówienie</Link>
              </Button>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}