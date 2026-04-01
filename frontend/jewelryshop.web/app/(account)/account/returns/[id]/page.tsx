"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getMyReturnById } from "@/features/returns/api";
import type { ReturnRequestDetailsDto } from "@/features/returns/types";
import { ReturnStatusBadge } from "@/components/returns/ReturnStatusBadge";
import { ReturnTimeline } from "@/components/returns/ReturnTimeline";
import { ReturnLineTable } from "@/components/returns/ReturnLineTable";
import { RefundSummaryCard } from "@/components/returns/RefundSummaryCard";



function printReturnLabel(data: ReturnRequestDetailsDto) {
  const popup = window.open("", "_blank", "width=760,height=980");
  if (!popup) return;

  const linesHtml = data.lines
    .map((line) => `<tr><td>${line.productNameSnapshot || line.skuSnapshot || line.orderItemId}</td><td>${line.quantityRequested}</td><td>${line.reasonCode}</td></tr>`)
    .join("");

  popup.document.write(`
    <html>
      <head>
        <title>Etykieta zwrotu ${data.rmaNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; }
          .label { border: 2px dashed #222; padding: 20px; border-radius: 12px; }
          h1 { margin: 0 0 12px; font-size: 22px; }
          p { margin: 6px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
          .small { color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="label">
          <h1>Etykieta zwrotu</h1>
          <p><strong>RMA:</strong> ${data.rmaNumber}</p>
          <p><strong>Zamówienie:</strong> ${data.orderId}</p>
          <p><strong>Powód:</strong> ${data.reason}</p>
          <table>
            <thead><tr><th>Pozycja</th><th>Ilość</th><th>Powód</th></tr></thead>
            <tbody>${linesHtml}</tbody>
          </table>
          <p class="small">Naklej etykietę na paczkę i nadaj zwrot zgodnie z instrukcją sklepu.</p>
        </div>
        <script>window.onload = () => window.print();</script>
      </body>
    </html>
  `);

  popup.document.close();
}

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

        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => printReturnLabel(data)}>
            Drukuj etykietę zwrotu
          </Button>
          {data.shipments?.[0]?.labelUrl && (
            <Button asChild variant="outline">
              <a href={data.shipments[0].labelUrl} target="_blank" rel="noreferrer">Pobierz etykietę od przewoźnika</a>
            </Button>
          )}
        </div>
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