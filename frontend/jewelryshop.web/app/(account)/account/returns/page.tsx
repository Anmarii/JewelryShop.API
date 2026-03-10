"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getMyReturns, type ReturnRequestListItemDto } from "@/lib/api/returns";
import { ReturnStatusBadge } from "@/components/returns/ReturnStatusBadge";



export default function ReturnsPage() {
  const [items, setItems] = useState<ReturnRequestListItemDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyReturns(1, 20)
      .then((res) => setItems(res.items ?? []))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Nie udało się pobrać zwrotów."));
  }, []);
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Zwroty i reklamacje</h1>
        <p className="text-sm text-slate-300">Lista Twoich zgłoszeń zwrotu.</p>
      </div>

      <Card>
       {error && <p className="text-sm text-red-200">{error}</p>}
        {!error && items.length === 0 && <p className="text-sm text-slate-300">Brak zgłoszeń zwrotu.</p>}
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-white">{item.rmaNumber}</p>
                <ReturnStatusBadge status={item.status} />
              </div>
              <p className="mt-1 text-xs text-slate-400">{formatDate(item.requestedAt)}</p>
              <p className="text-sm text-slate-300">Szacowany zwrot: {formatMoney(item.estimatedRefundAmount)}</p>
              <Link href={`/account/returns/${item.id}`} className="mt-2 inline-block text-xs text-primary hover:text-primary/80">
                Szczegóły →
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}