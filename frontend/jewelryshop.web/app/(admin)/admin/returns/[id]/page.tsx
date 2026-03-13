"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  getAdminReturnById,
  type ReturnRequestDetailsDto,
  type ReturnRequestLineDto
} from "@/lib/api/returns";
import {
  updateAdminReturnStatus,
  inspectAdminReturnLine,
  refundAdminReturn
} from "@/lib/api/adminReturns";

export default function AdminReturnDetailsPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ReturnRequestDetailsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const returnId = params?.id;

  async function reload() {
    if (!returnId) return;
    const dto = await getAdminReturnById(returnId);
    setData(dto);
  }

  useEffect(() => {
    if (!returnId) return;
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [returnId]);

  const lines = useMemo(() => data?.lines ?? [], [data?.lines]);

  async function setStatus(status: string, comment?: string) {
    if (!returnId) return;
    setMsg(null);
    await updateAdminReturnStatus(returnId, { status: status as any, comment });
    await reload();
    setMsg(`Status ustawiony: ${status}`);
  }

  async function inspectLine(line: ReturnRequestLineDto) {
    if (!returnId) return;
    setMsg(null);
    await inspectAdminReturnLine(returnId, {
      lineId: line.id,
      quantityApproved: line.quantityRequested,
      quantityReceived: line.quantityRequested,
      lineRefundAmount: line.lineRefundAmount ?? line.unitPriceSnapshot * line.quantityRequested,
      condition: "Good",
      inspectionNote: "OK"
    });
    await reload();
    setMsg("Pozycja zwrotu zinspekowana.");
  }

  async function doRefund() {
    if (!returnId || !data) return;
    setMsg(null);
    await refundAdminReturn(returnId, {
      finalRefundAmount: data.finalRefundAmount ?? data.estimatedRefundAmount,
      comment: "Refund wykonany przez panel admina"
    });
    await reload();
    setMsg("Refund został uruchomiony.");
  }

  if (loading) return <Card>Ładowanie...</Card>;
  if (!data) return <Card>Nie znaleziono zwrotu.</Card>;

  return (
    <section className="space-y-6">
      <Card>
        <h1 className="text-2xl font-bold">Zwrot {data.rmaNumber}</h1>
        <p>Status: {data.status}</p>
        <p>Refund: {data.refundStatus}</p>
        <p>Szacowana kwota: {data.estimatedRefundAmount}</p>
        <p>Finalna kwota: {data.finalRefundAmount ?? "-"}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => setStatus("Approved")}>Akceptuj zgłoszenie</Button>
          <Button variant="secondary" onClick={() => setStatus("InTransit")}>Potwierdź nadanie zwrotu</Button>
          <Button variant="secondary" onClick={() => setStatus("Received")}>Potwierdź odbiór paczki</Button>
          <Button variant="secondary" onClick={() => setStatus("Inspected")}>Oznacz jako zinspekowane</Button>
          <Button variant="outline" onClick={doRefund}>Zatwierdź i zwróć płatność</Button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-xl font-bold">Linie zwrotu</h2>
        <div className="space-y-3">
          {lines.map((line) => (
            <div key={line.id} className="rounded-xl border border-zinc-200 p-3">
              <p className="font-medium">{line.productNameSnapshot || line.skuSnapshot}</p>
              <p>Ilość: {line.quantityRequested}</p>
              <p>Kwota: {line.lineRefundAmount ?? line.unitPriceSnapshot * line.quantityRequested}</p>
              <div className="mt-2">
                <Button size="sm" onClick={() => inspectLine(line)}>Inspekcja tej pozycji</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {msg && <Card>{msg}</Card>}
    </section>
  );
}