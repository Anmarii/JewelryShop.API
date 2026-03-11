"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { getAdminReturns, type ReturnRequestListItemDto } from "@/lib/api/returns";
import { formatDate } from "@/lib/format/date";
import { ReturnStatusBadge } from "@/components/returns/ReturnStatusBadge";

export default function AdminReturnsPage() {
  const [items, setItems] = useState<ReturnRequestListItemDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminReturns(1, 30)
      .then((res) => setItems(res.items ?? []))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Nie udało się pobrać zwrotów."));
  }, []);

  return (
    <section className="space-y-6">
     <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-3xl font-bold text-zinc-900">Zwroty</h2>
        <p className="text-zinc-600">Wszystkie zgłoszenia zwrotów klientów.</p>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        {error && <p className="text-red-700">{error}</p>}
        {!error && items.length === 0 && <p className="text-zinc-600">Brak zgłoszeń.</p>}

      
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-zinc-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-zinc-900">{item.rmaNumber}</span>
                <ReturnStatusBadge status={item.status} />
              </div>
              <p className="mt-1 text-sm text-zinc-500">{formatDate(item.requestedAt)}</p>
              <Link href={`/admin/returns/${item.id}`} className="mt-2 inline-block text-sm font-medium text-lime-700 hover:text-lime-800">
                Szczegóły →
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
