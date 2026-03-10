"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { OrderItemDto } from "@/lib/api/orders";
import { createReturnRequest } from "../../lib/api/returns";

type Props = {
  orderId: string;
  items: OrderItemDto[];
};

type LineState = {
  selected: boolean;
  quantity: number;
  reasonCode: string;
  note: string;
};

type ReturnLineDto = {
  orderItemId: string;
  quantityRequested: number;
  reasonCode: string;
};

type ReturnShipmentDto = {
  labelUrl?: string | null;
};

type ReturnRequestDetailsDto = {
  rmaNumber: string;
  orderId: string;
  reason: string;
  lines: ReturnLineDto[];
  shipments?: ReturnShipmentDto[];
};

const reasonOptions = [
  "TooSmall",
  "TooLarge",
  "Damaged",
  "Defective",
  "WrongItem",
  "NotAsDescribed",
  "Other",
] as const;

export function ReturnRequestForm({ orderId, items }: Props) {
  const validItems = useMemo(() => items.filter((item) => !!item.id), [items]);

  const [reason, setReason] = useState("Chcę zwrócić produkty");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [createdReturn, setCreatedReturn] = useState<ReturnRequestDetailsDto | null>(null);
  const [lines, setLines] = useState<Record<string, LineState>>({});

  useEffect(() => {
    setLines((prev) => {
      const next: Record<string, LineState> = {};

      for (const item of validItems) {
        const itemId = item.id as string;
        next[itemId] = prev[itemId] ?? {
          selected: false,
          quantity: 1,
          reasonCode: "Other",
          note: "",
        };
      }

      return next;
    });
  }, [validItems]);

  function toggleLine(orderItemId: string, selected: boolean) {
    setLines((prev) => ({
      ...prev,
      [orderItemId]: { ...prev[orderItemId], selected },
    }));
  }

  function updateLine(orderItemId: string, patch: Partial<LineState>) {
    setLines((prev) => ({
      ...prev,
      [orderItemId]: { ...prev[orderItemId], ...patch },
    }));
  }

  function printLabel(ret: ReturnRequestDetailsDto) {
    const popup = window.open("", "_blank", "width=760,height=980");
    if (!popup) return;

    const linesHtml = ret.lines
      .map((line: ReturnLineDto) => `<tr><td>${line.orderItemId}</td><td>${line.quantityRequested}</td><td>${line.reasonCode}</td></tr>`)
      .join("");

    popup.document.write(`
      <html>
        <head>
          <title>Etykieta zwrotu ${ret.rmaNumber}</title>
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
            <p><strong>RMA:</strong> ${ret.rmaNumber}</p>
            <p><strong>Zamówienie:</strong> ${ret.orderId}</p>
            <p><strong>Powód:</strong> ${ret.reason}</p>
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

  async function onSubmit() {
    setBusy(true);
    setMessage(null);

    try {
      const selectedLines = validItems
        .filter((item) => lines[item.id as string]?.selected)
        .map((item) => {
          const state = lines[item.id as string];
          const safeQty = Math.max(1, Math.min(item.quantity, Number(state.quantity || 1)));
          return {
            orderItemId: item.id as string,
            quantityRequested: safeQty,
            reasonCode: state.reasonCode,
            customerNote: state.note.trim() || undefined,
          };
        });

      if (selectedLines.length === 0) {
        setMessage("Wybierz przynajmniej jeden produkt do zwrotu.");
        return;
      }

      const created = (await createReturnRequest(orderId, {
        reason,
        customerComment: comment || undefined,
        lines: selectedLines,
      })) as ReturnRequestDetailsDto;

      setCreatedReturn(created);
      setMessage("Zwrot został rozpoczęty. Możesz od razu wydrukować etykietę.");
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : "Nie udało się rozpocząć zwrotu.");
    } finally {
      setBusy(false);
    }
  }

  const backendLabelUrl = createdReturn?.shipments?.[0]?.labelUrl;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">Wybierz produkty, które chcesz zwrócić, ustaw ilość i powód.</p>

      <div className="space-y-3">
        {validItems.map((item) => {
          const itemId = item.id as string;
          const state = lines[itemId] ?? {
            selected: false,
            quantity: 1,
            reasonCode: "Other",
            note: "",
          };

          return (
            <div key={itemId} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={state.selected}
                  onChange={(e) => toggleLine(itemId, e.target.checked)}
                />
                <span className="text-sm text-slate-200">
                  {item.productNameSnapshot || item.skuSnapshot} (kupiono: {item.quantity})
                </span>
              </label>

              {state.selected && (
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <Input
                    type="number"
                    min={1}
                    max={item.quantity}
                    value={state.quantity}
                    onChange={(e) => updateLine(itemId, { quantity: Number(e.target.value) || 1 })}
                    placeholder="Ilość"
                  />

                  <select
                    className="h-10 rounded-md border border-input bg-card/60 px-3 text-sm text-slate-200"
                    value={state.reasonCode}
                    onChange={(e) => updateLine(itemId, { reasonCode: e.target.value })}
                  >
                    {reasonOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <Input
                    value={state.note}
                    onChange={(e) => updateLine(itemId, { note: e.target.value })}
                    placeholder="Notatka do pozycji (opcjonalnie)"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ogólny powód zwrotu" />
      <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Komentarz (opcjonalnie)" />

      {message && <p className="text-sm text-slate-300">{message}</p>}

      <div className="flex flex-wrap gap-3">
        <Button onClick={onSubmit} disabled={busy}>
          {busy ? "Przetwarzanie..." : "Rozpocznij zwrot"}
        </Button>

        {createdReturn && (
          <Button variant="secondary" onClick={() => printLabel(createdReturn)}>
            Drukuj etykietę zwrotu
          </Button>
        )}

        {backendLabelUrl && (
          <Button asChild variant="outline">
            <a href={backendLabelUrl} target="_blank" rel="noreferrer">Pobierz etykietę od przewoźnika</a>
          </Button>
        )}
      </div>
    </div>
  );
}