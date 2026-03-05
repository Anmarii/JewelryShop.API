"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrderById, type OrderDetailsDto } from "@/lib/api/orders";
import { ApiError } from "@/lib/api/client";
import { useParams } from "next/navigation";

export default function OrderDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginHref = useMemo(
    () => `/account/login?redirect=${encodeURIComponent(`/account/orders/${id}`)}`,
    [id]
  );


  useEffect(() => {
    let cancelled = false;


    async function load() {
      setLoading(true);
      setError(null);

      try {
        const data = await getOrderById(id);
        if (cancelled) return;
        setOrder(data);
        setIsUnauthorized(false);
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof ApiError && e.status === 401) {
          setIsUnauthorized(true);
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
  }, [id]);

  if (loading) {
    return <Card className="p-6 text-sm text-slate-300">Ładowanie zamówienia…</Card>;
  }

  if (isUnauthorized) {
    return (
      <Card className="space-y-3 p-6 text-sm text-slate-300">
        <p>Aby zobaczyć szczegóły zamówienia, zaloguj się.</p>
        <Link href={loginHref} className="text-primary hover:text-primary/80">
          Przejdź do logowania →
        </Link>
      </Card>
    );
  }


  if (error || !order) {
    return <Card className="p-6 text-sm text-red-200">{error ?? "Nie znaleziono zamówienia."}</Card>;
  }

  return (
    <section className="space-y-6">
      <Link href="/account/orders" className="text-sm text-slate-400 hover:text-white">
        ← Wróć do zamówień
      </Link>

      <div>
        <h1 className="text-3xl font-semibold text-white">Zamówienie {order.id}</h1>
        <p className="text-sm text-slate-300">Status: {order.status}</p>
      </div>

      <Card>
        <div className="grid gap-4 text-sm text-slate-300 md:grid-cols-2">
          <div>
            <div className="text-xs text-slate-400">Data zamówienia</div>
            <div>{formatDate(order.createdAt)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Suma</div>
            <div className="text-primary">{formatMoney(order.totalAmount)}</div>
          </div>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold text-white">Pozycje</h2>
        <div className="space-y-2 text-sm text-slate-300">
          {order.items.map((item) => (
            <div key={item.productVariantId} className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <div>SKU: {item.skuSnapshot}</div>
                <div className="text-xs text-slate-400">Ilość: {item.quantity}</div>
              </div>
              <div className="text-primary">{formatMoney(item.lineTotalSnapshot)}</div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}