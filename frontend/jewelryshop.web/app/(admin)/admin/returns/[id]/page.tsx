"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getAdminReturnById, type ReturnRequestDetailsDto } from "@/lib/api/returns";
import { ReturnStatusBadge } from "@/components/returns/ReturnStatusBadge";
import { ReturnLineTable } from "@/components/returns/ReturnLineTable";
import { ReturnTimeline } from "@/components/returns/ReturnTimeline";

export default function AdminReturnDetailsPage() {
  const params = useParams<{ id: string }>();
  const returnId = params?.id;
  const [data, setData] = useState<ReturnRequestDetailsDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!returnId) return;
    getAdminReturnById(returnId)
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Nie udało się pobrać zwrotu."));
  }, [returnId]);

  if (error) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</Card>;
  if (!data) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie...</Card>;

  return (
    <section className="space-y-6">
      <Link href="/admin/returns" className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do listy zwrotów</Link>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl font-bold text-zinc-900">{data.rmaNumber}</h2>
          <ReturnStatusBadge status={data.status} />
        </div>
        <p className="mt-2 text-zinc-600">Powód: {data.reason}</p>
      </Card>
      
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="mb-3 text-xl font-semibold text-zinc-900">Pozycje</h3>
        <ReturnLineTable lines={data.lines} />
      </Card>

      <Card>
        <h2 className="mb-3 text-base text-white">Historia</h2>
        <ReturnTimeline events={data.events} />
      </Card>
    </section>
  );
}
