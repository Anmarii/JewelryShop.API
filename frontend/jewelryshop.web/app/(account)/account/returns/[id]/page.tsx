"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getMyReturnById, type ReturnRequestDetailsDto } from "@/lib/api/returns";
import { ReturnStatusBadge } from "@/components/returns/ReturnStatusBadge";
import { ReturnTimeline } from "@/components/returns/ReturnTimeline";
import { ReturnLineTable } from "@/components/returns/ReturnLineTable";
import { RefundSummaryCard } from "@/components/returns/RefundSummaryCard";

export default function ReturnDetailsPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ReturnRequestDetailsDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    getMyReturnById(params.id)
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Błąd pobierania zwrotu."));
  }, [params?.id]);

  if (error) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</Card>;
  if (!data) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie...</Card>;

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/account/returns" className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do zwrotów</Link>
        <ReturnStatusBadge status={data.status} />
      </div>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-zinc-900">{data.rmaNumber}</h1>
        <p className="mt-1 text-zinc-600">Powód: {data.reason}</p>
      </Card>

      <RefundSummaryCard
        estimatedRefundAmount={data.estimatedRefundAmount}
        finalRefundAmount={data.finalRefundAmount}
        refundStatus={data.refundStatus}
      />

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-2xl font-bold text-zinc-900">Pozycje zwrotu</h2>
        <ReturnLineTable lines={data.lines} />
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-2xl font-bold text-zinc-900">Historia</h2>
        <ReturnTimeline events={data.events} />
      </Card>
    </section>
  );
}