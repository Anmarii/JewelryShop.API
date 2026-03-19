"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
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

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function resolveImageUrl(url?: string | null) {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (!API_BASE) return url;
  return `${API_BASE.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

const reasonOptions = [
  { value: "NotAsDescribed", label: "Produkt niezgodny z opisem" },
  { value: "Other", label: "Kupiony przez pomyłkę" },
  { value: "TooSmall", label: "Nie pasuje mi" },
  { value: "Damaged", label: "Uszkodzony" },
] as const;

export function ReturnRequestForm({ orderId, items }: Props) {
  const validItems = useMemo(() => items.filter((item) => !!item.id), [items]);

  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [createdReturn, setCreatedReturn] = useState<ReturnRequestDetailsDto | null>(null);
  const [lines, setLines] = useState<Record<string, LineState>>({});

  const maxReturnableByItem = useMemo(() => {
    return validItems.reduce<Record<string, number>>((acc, item) => {
      const itemId = item.id as string;
      const remaining = Number.isFinite(item.remainingReturnableQuantity)
        ? Math.max(0, Math.floor(item.remainingReturnableQuantity as number))
        : item.quantity;

      acc[itemId] = Math.min(item.quantity, remaining);
      return acc;
    }, {});
  }, [validItems]);

  useEffect(() => {
    setLines((prev) => {
      const next: Record<string, LineState> = {};

      for (const item of validItems) {
        const itemId = item.id as string;
        const maxReturnable = maxReturnableByItem[itemId] ?? item.quantity;
        const previousState = prev[itemId];
        const sanitizedQuantity = Math.max(
          1,
          Math.min(maxReturnable > 0 ? maxReturnable : 1, Number(previousState?.quantity || 1)),
        );
        next[itemId] = prev[itemId] ?? {
          selected: false,
          quantity: maxReturnable > 0 ? sanitizedQuantity : 1,
          reasonCode: "Other",
          note: "",
        };

        if (previousState) {
          next[itemId] = {
            ...previousState,
            selected: maxReturnable > 0 ? previousState.selected : false,
            quantity: maxReturnable > 0 ? sanitizedQuantity : 1,
          };
        }
      }

      return next;
    });
  }, [maxReturnableByItem, validItems]);

  function toggleLine(orderItemId: string, selected: boolean) {
    if((maxReturnableByItem[orderItemId] ?? 0) <=0) return;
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

  function changeQuantity(orderItemId: string, current: number, delta: number, max: number) {
    if (max <= 0) return;
    const next = Math.max(1, Math.min(max, current + delta));
    updateLine(orderItemId, { quantity: next });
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
          const maxReturnable = maxReturnableByItem[item.id as string] ?? item.quantity;
          const safeQty = Math.max(1, Math.min(maxReturnable, Number(state.quantity || 1)));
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
        reason: "Zwrot produktów",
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
      <p className="text-sm text-zinc-600">Wybierz produkty, ilość do zwrotu i powód.</p>

      <div className="space-y-3">
        {validItems.map((item) => {
          const itemId = item.id as string;
          const maxReturnable = maxReturnableByItem[itemId] ?? item.quantity;
          const isUnavailable = maxReturnable <= 0;
          const state = lines[itemId] ?? {
            selected: false,
            quantity: 1,
            reasonCode: "Other",
            note: "",
          };
          const imageUrl = resolveImageUrl(item.mainImageUrl);

          return (
            <div
              key={itemId}
              className={`rounded-2xl border p-4 transition-colors duration-200 ${
                isUnavailable
                  ? "border-zinc-200 bg-zinc-100 opacity-75"
                  : "border-zinc-200 bg-white hover:border-lime-500"
              }`}
            >
              <div className="grid gap-3 md:grid-cols-[96px_1fr]">
                <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 transition-colors duration-200 hover:border-orange-400">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={item.productNameSnapshot ?? item.skuSnapshot ?? "Produkt"}
                      fill
                      unoptimized
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-zinc-400">Brak zdjęcia</div>
                  )}
                </div>

                <div>
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={state.selected && !isUnavailable}
                      disabled={isUnavailable}
                      onChange={(e) => toggleLine(itemId, e.target.checked)}
                    />
                    <span className="text-sm text-zinc-700">
                      {item.productNameSnapshot || item.skuSnapshot} (kupiono: {item.quantity})
                    </span>
                  </label>

                  <p className="mt-2 text-xs text-zinc-600">
                    {isUnavailable
                      ? "Ta pozycja nie jest już dostępna do kolejnego zwrotu."
                      : `Do zwrotu pozostało: ${maxReturnable}`}
                  </p>

                  {!isUnavailable && state.selected && (
                    <div className="mt-3 grid gap-3 md:grid-cols-[auto_1fr_1fr] md:items-center">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={state.quantity <= 1}
                          onClick={() => changeQuantity(itemId, state.quantity, -1, maxReturnable)}
                        >
                          -
                        </Button>
                        <Input
                          type="number"
                          min={1}
                          max={maxReturnable}
                          value={state.quantity}
                          onChange={(e) =>
                            updateLine(itemId, {
                              quantity: Math.max(1, Math.min(maxReturnable, Number(e.target.value) || 1)),
                            })}
                          className="w-20 text-center"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={state.quantity >= maxReturnable}
                          onClick={() => changeQuantity(itemId, state.quantity, 1, maxReturnable)}
                        >
                          +
                        </Button>
                      </div>

                      <select
                        className="h-10 rounded-md border border-input bg-white px-3 text-sm text-zinc-700 transition-colors duration-200 hover:border-orange-400"
                        value={state.reasonCode}
                        onChange={(e) => updateLine(itemId, { reasonCode: e.target.value })}
                      >
                        {reasonOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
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
              </div>
            </div>
          );
        })}
      </div>

      <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Komentarz (opcjonalnie)" />

      {message && <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 hover:border-orange-400">{message}</p>}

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