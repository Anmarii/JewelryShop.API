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

  if (error) return <Card className="text-red-200">{error}</Card>;
  if (!data) return <Card className="text-slate-300">Ładowanie...</Card>;

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/account/returns" className="text-sm text-slate-400 hover:text-white">← Wróć do zwrotów</Link>
        <ReturnStatusBadge status={data.status} />
      </div>

      <Card>
        <h1 className="text-xl text-white">{data.rmaNumber}</h1>
        <p className="text-sm text-slate-300">Powód: {data.reason}</p>
      </Card>

      <RefundSummaryCard
        estimatedRefundAmount={data.estimatedRefundAmount}
        finalRefundAmount={data.finalRefundAmount}
        refundStatus={data.refundStatus}
      />

      <Card>
        <h2 className="mb-3 text-base text-white">Pozycje zwrotu</h2>
        <ReturnLineTable lines={data.lines} />
      </Card>

      <Card>
        <h2 className="mb-3 text-base text-white">Historia</h2>
        <ReturnTimeline events={data.events} />
      </Card>
    </section>
  );
}
