"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getMyReturns } from "@/features/returns/api";
import type { ReturnRequestListItemDto } from "@/features/returns/types";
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
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-4xl font-bold text-zinc-900">Zwroty i reklamacje</h1>
        <p className="mt-1 text-zinc-600">Historia zgłoszeń i szybki dostęp do szczegółów.</p>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        {error && <p className="text-red-700">{error}</p>}
        {!error && items.length === 0 && <p className="text-zinc-600">Brak zgłoszeń zwrotu.</p>}

        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-zinc-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-zinc-900">{item.rmaNumber}</p>
                <ReturnStatusBadge status={item.status} />
              </div>
              <p className="mt-1 text-sm text-zinc-500">{formatDate(item.requestedAt)}</p>
              <p className="text-sm text-zinc-700">Szacowany zwrot: {formatMoney(item.estimatedRefundAmount)}</p>
              <Link href={`/account/returns/${item.id}`} className="mt-2 inline-block text-sm font-medium text-lime-700 hover:text-lime-800">Szczegóły →</Link>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}