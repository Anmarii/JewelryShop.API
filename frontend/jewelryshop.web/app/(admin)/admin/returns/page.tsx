"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { getAdminReturns, type ReturnRequestListItemDto } from "@/lib/api/returns";

export default function AdminReturnsPage() {
  const [items, setItems] = useState<ReturnRequestListItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminReturns(1, 50)
      .then((r) => setItems(r.items ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Card>Ładowanie zwrotów...</Card>;

  return (
    <section className="space-y-4">
      <Card>
        <h1 className="text-3xl font-bold">Zwroty (admin)</h1>
      </Card>

      {items.map((it) => (
        <Card key={it.id} className="flex items-center justify-between">
          <div>
            <p className="font-semibold">{it.rmaNumber}</p>
            <p>Status: {it.status} / Refund: {it.refundStatus}</p>
          </div>
          <Link href={`/admin/returns/${it.id}`} className="text-lime-700 font-medium">
            Otwórz
          </Link>
        </Card>
      ))}
    </section>
  );
}