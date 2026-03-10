"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getAdminReturnById, type ReturnRequestDetailsDto } from "@/lib/api/returns";
import { ReturnStatusBadge } from "@/components/returns/ReturnStatusBadge";
import { ReturnLineTable } from "@/components/returns/ReturnLineTable";
import { ReturnTimeline } from "@/components/returns/ReturnTimeline";

export default function AdminReturnDetailsPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ReturnRequestDetailsDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    getAdminReturnById(params.id)
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Nie udało się pobrać zwrotu."));
  }, [params?.id]);

  if (error) return <Card className="text-red-200">{error}</Card>;
  if (!data) return <Card className="text-slate-300">Ładowanie...</Card>;

  return (
    <section className="space-y-6">
      <Link href="/admin/returns" className="text-sm text-slate-400 hover:text-white">← Wróć do listy</Link>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl text-white">{data.rmaNumber}</h1>
          <ReturnStatusBadge status={data.status} />
        </div>
        <p className="mt-2 text-sm text-slate-300">Powód: {data.reason}</p>
      </Card>

      <Card>
        <h2 className="mb-3 text-base text-white">Pozycje</h2>
        <ReturnLineTable lines={data.lines} />
      </Card>

      <Card>
        <h2 className="mb-3 text-base text-white">Historia</h2>
        <ReturnTimeline events={data.events} />
      </Card>
    </section>
  );
}
