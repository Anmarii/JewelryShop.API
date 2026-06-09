"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { formatMoney } from "@/lib/format/money";
import { ReturnLineTable } from "@/components/returns/ReturnLineTable";
import { ReturnTimeline } from "@/components/returns/ReturnTimeline";
import {
  getAdminReturnById,
  inspectAdminReturnLine,
  refundAdminReturn,
  updateAdminReturnStatus
} from "@/features/returns/api";
import type {
  ReturnRequestDetailsDto,
  ReturnRequestLineDto,
  UpdateReturnStatusDto
} from "@/features/returns/types";

export default function AdminReturnDetailsPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ReturnRequestDetailsDto | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [msgKind, setMsgKind] = useState<"success" | "error">("success");
  const [busyAction, setBusyAction] = useState(false);

  const returnId = params?.id;

  const reload = useCallback(async () => {
    if (!returnId) return;
    const dto = await getAdminReturnById(returnId);
    setData(dto);
  }, [returnId]);

  useEffect(() => {
    if (!returnId) return;

    void getAdminReturnById(returnId).then((dto) => setData(dto));
  }, [returnId]);

  const lines = useMemo(() => data?.lines ?? [], [data?.lines]);
  const status = data?.status;
  const refundStatus = data?.refundStatus;
  const canApprove = status === "Requested";
  const canReject = status === "Requested" || status === "Approved";
  const canMarkInTransit = status === "Approved";
  const canMarkReceived = status === "InTransit";
  const canInspect = status === "Received";
  const canRefund = status === "Inspected" && (refundStatus === "None" || refundStatus === "Failed");

  async function setStatus(status: UpdateReturnStatusDto["status"], comment?: string) {
    if (!returnId) return;
    setMsg(null);
    setBusyAction(true);
    try {
      await updateAdminReturnStatus(returnId, { status, comment });
      await reload();
      setMsgKind("success");
      setMsg(`Status ustawiony: ${status}`);
    } catch (e: unknown) {
      setMsgKind("error");
      setMsg(e instanceof ApiError ? e.message : "Nie udało się zaktualizować statusu zwrotu.");
    } finally {
      setBusyAction(false);
    }
  }

  async function inspectLine(line: ReturnRequestLineDto) {
    if (!returnId) return;
    setMsg(null);
    setBusyAction(true);
    try {
      await inspectAdminReturnLine(returnId, {
        lineId: line.id,
        quantityApproved: line.quantityRequested,
        quantityReceived: line.quantityRequested,
        lineRefundAmount: line.lineRefundAmount ?? line.unitPriceSnapshot * line.quantityRequested,
        condition: "Good",
        inspectionNote: "OK"
      });
      await reload();
      setMsgKind("success");
      setMsg("Pozycja zwrotu zinspekowana.");
    } catch (e: unknown) {
      setMsgKind("error");
      setMsg(e instanceof ApiError ? e.message : "Nie udało się zinspekować pozycji zwrotu.");
    } finally {
      setBusyAction(false);
    }
  }

  async function doRefund() {
    if (!returnId || !data) return;
    setMsg(null);
    setBusyAction(true);
    try {
      await refundAdminReturn(returnId, {
        finalRefundAmount: data.finalRefundAmount ?? data.estimatedRefundAmount,
        comment: "Refund wykonany przez panel admina"
      });
      await reload();
      setMsgKind("success");
      setMsg("Refund został uruchomiony.");
    } catch (e: unknown) {
      setMsgKind("error");
      setMsg(e instanceof ApiError ? e.message : "Nie udało się uruchomić refundu.");
    } finally {
      setBusyAction(false);
    }
  }

  if (!returnId) return <Card>Nie znaleziono zwrotu.</Card>;
  if (!data) return <Card>Ładowanie...</Card>;

  return (
    <section className="space-y-6">
      <Card>
        <h1 className="text-2xl font-bold">Zwrot {data.rmaNumber}</h1>
        <p>Klient: {data.customerName || "-"} ({data.customerEmail || "-"})</p>
        <p>Status: {data.status}</p>
        <p>Refund: {data.refundStatus}</p>
        <p>Szacowana kwota: {formatMoney(data.estimatedRefundAmount)}</p>
        <p>Finalna kwota: {data.finalRefundAmount != null ? formatMoney(data.finalRefundAmount) : "-"}</p>
        <p>Ilość artykułów: {data.totalItemsQuantity}</p>
        <p>Powód zgłoszenia: {data.reason || "-"}</p>
        <p>Wiadomość klienta: {data.customerComment?.trim() || "-"}</p>

        <div className="mt-4 flex flex-wrap gap-2">
           {canApprove && <Button disabled={busyAction} onClick={() => setStatus("Approved")}>Akceptuj zgłoszenie</Button>}
          {canReject && <Button disabled={busyAction} variant="destructive" onClick={() => setStatus("Rejected")}>Odrzuć zwrot</Button>}
          {canMarkInTransit && <Button disabled={busyAction} variant="secondary" onClick={() => setStatus("InTransit")}>Potwierdź nadanie zwrotu</Button>}
          {canMarkReceived && <Button disabled={busyAction} variant="secondary" onClick={() => setStatus("Received")}>Potwierdź odbiór paczki</Button>}
          {canInspect && <Button disabled={busyAction} variant="secondary" onClick={() => setStatus("Inspected")}>Oznacz jako zinspekowane</Button>}
          {canRefund && <Button disabled={busyAction} variant="outline" onClick={doRefund}>Zatwierdź i zwróć płatność</Button>}
          {(status === "Requested" || status === "Approved" || status === "InTransit" || status === "Received" || status === "Inspected") && (
            <Button disabled={busyAction} variant="outline" onClick={() => setStatus("Cancelled")}>Anuluj zwrot</Button>
          )}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-xl font-bold">Linie zwrotu</h2>
        <ReturnLineTable lines={lines} />

        <div className="space-y-3">
          {lines.map((line) => (
            <div key={line.id} className="rounded-xl border border-zinc-200 p-3">
              <p className="text-sm text-zinc-700">{line.productNameSnapshot || line.skuSnapshot || "Pozycja zwrotu"}</p>
              <div className="mt-2">
                <Button size="sm" disabled={busyAction} onClick={() => inspectLine(line)}>Inspekcja tej pozycji</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 text-xl font-bold">Historia zwrotu</h2>
        <ReturnTimeline events={data.events} />
      </Card>
      {msg && (
        <Card className={msgKind === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}>
          {msg}
        </Card>
      )}
    </section>
  );
}