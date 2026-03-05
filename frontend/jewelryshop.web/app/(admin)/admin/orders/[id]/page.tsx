"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrderById, updateAdminOrderStatus, type OrderDetailsDto } from "@/lib/api/orders";

type Props = { params: { id: string } };

const allStatuses = ["PendingPayment", "Paid", "Shipped", "Completed", "Cancelled", "PaymentHold", "ManualReview"];

export default function AdminOrderDetailsPage({ params }: Props) {
  const orderId = params.id;

  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canSave = useMemo(() => !!order && !!nextStatus && nextStatus !== order.status && !saving, [nextStatus, order, saving]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setSuccess(null);

      try {
        const details = await getOrderById(orderId);
        if (cancelled) return;

        setOrder(details);
        setNextStatus(details.status);
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          setError("Brak uprawnień do podglądu zamówienia administracyjnie.");
        } else if (e instanceof ApiError && e.status === 404) {
          setError("Nie znaleziono zamówienia.");
        } else {
          setError(e instanceof Error ? e.message : "Nie udało się pobrać szczegółów zamówienia.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  async function saveStatus() {
    if (!canSave || !order) return;

    setSaving(true);
    setSuccess(null);
    setError(null);

    try {
      const updated = await updateAdminOrderStatus(order.id, nextStatus);
      setOrder(updated);
      setNextStatus(updated.status);
      setSuccess("Status zamówienia został zaktualizowany.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się zaktualizować statusu.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Card className="p-6 text-sm text-slate-300">Ładowanie szczegółów zamówienia…</Card>;
  }

  if (error && !order) {
    return <Card className="p-6 text-sm text-red-200">{error}</Card>;
  }

  if (!order) {
    return <Card className="p-6 text-sm text-red-200">Nie znaleziono zamówienia.</Card>;
  }

  return (
    <section className="space-y-6">
      <Link href="/admin/orders" className="text-sm text-slate-400 hover:text-white">
        ← Wróć do listy zamówień
      </Link>

      <div>
        <h2 className="text-2xl font-semibold text-white">Obsługa zamówienia {order.id}</h2>
        <p className="text-sm text-slate-300">Klient: {order.customerName || order.customerEmail}</p>
      </div>

      <Card>
        <div className="grid gap-4 text-sm text-slate-300 md:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Data zamówienia</p>
            <p>{formatDate(order.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Suma</p>
            <p className="text-primary">{formatMoney(order.totalAmount)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">E-mail klienta</p>
            <p>{order.customerEmail}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Aktualny status</p>
            <p>{order.status}</p>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-base font-semibold text-white">Zmiana statusu</h3>
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center">
          <select
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
          >
            {allStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <Button onClick={saveStatus} disabled={!canSave}>
            {saving ? "Zapisywanie..." : "Zapisz status"}
          </Button>
        </div>

        {success && <p className="mt-3 text-sm text-emerald-300">{success}</p>}
        {error && <p className="mt-3 text-sm text-red-200">{error}</p>}
      </Card>

      <Card>
        <h3 className="mb-4 text-base font-semibold text-white">Pozycje zamówienia</h3>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.productVariantId} className="flex items-center justify-between border-b border-slate-800 pb-3 text-sm">
              <div>
                <p className="text-white">{item.productNameSnapshot || "Produkt"}</p>
                <p className="text-xs text-slate-400">SKU: {item.skuSnapshot}</p>
                <p className="text-xs text-slate-500">Ilość: {item.quantity}</p>
              </div>
              <p className="font-semibold text-primary">{formatMoney(item.lineTotalSnapshot)}</p>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}