"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getOrderById, type OrderDetailsDto } from "@/lib/api/orders";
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

  if (error) return <Card className="text-red-200">{error}</Card>;
  if (!order) return <Card className="text-slate-300">Ładowanie...</Card>;

  return (
    <section className="space-y-6">
      <Link href={`/account/orders/${order.id}`} className="text-sm text-slate-400 hover:text-white">
        ← Wróć do zamówienia
      </Link>

      <Card>
        <h1 className="text-xl text-white">Rozpocznij zwrot dla zamówienia {order.orderNumber}</h1>
        <p className="mt-1 text-sm text-slate-300">
          Zaznacz produkty do zwrotu, ustaw ilość i wybierz powód dla każdej pozycji.
        </p>

        <div className="mt-4">
          <ReturnRequestForm orderId={order.id} items={order.items} />
        </div>
      </Card>
    </section>
  );
}