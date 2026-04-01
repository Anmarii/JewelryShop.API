"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getOrderById } from "@/features/orders/api";
import type { OrderDetailsDto } from "@/features/orders/types";
import { ReturnRequestForm } from "@/components/returns/ReturnRequestForm";

export default function CreateReturnFromOrderPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    getOrderById(params.id)
      .then(setOrder)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Nie udało się pobrać zamówienia."));
  }, [params?.id]);

  if (error) {
    return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 hover:border-orange-400">{error}</Card>;
  }

  if (!order) {
    return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie...</Card>;
  }

  return (
    <section className="space-y-6">
      <Link href={`/account/orders/${order.id}`} className="text-sm font-medium text-lime-700 transition hover:text-lime-800">
        ← Wróć do zamówienia
      </Link>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-zinc-900">Rozpocznij zwrot dla zamówienia {order.orderNumber}</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Zaznacz produkty do zwrotu, ustaw ilość i wybierz powód dla każdej pozycji.
        </p>

        <div className="mt-5">
          <ReturnRequestForm orderId={order.id} items={order.items} />
        </div>
      </Card>
    </section>
  );
}