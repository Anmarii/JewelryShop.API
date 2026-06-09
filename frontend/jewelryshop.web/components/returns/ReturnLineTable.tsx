import Image from "next/image";
import { formatMoney } from "@/lib/format/money";
import { resolveMediaUrl } from "@/lib/media/resolveMediaUrl";
import type { ReturnRequestLineDto } from "@/features/returns/types.ts";

type Props = {
  lines: ReturnRequestLineDto[];
};

export function ReturnLineTable({ lines }: Props) {
  if (lines.length === 0) return <p className="text-sm text-zinc-500">Brak pozycji.</p>;

  return (
    <div className="space-y-3">
      {lines.map((line) => (
        <div key={line.id} className="grid gap-4 rounded-xl border border-zinc-200 p-4 sm:grid-cols-[88px_1fr_auto] sm:items-start">
          <div className="relative h-[88px] w-[88px] overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
            {line.mainImageUrl ? (
              <Image
                src={resolveMediaUrl(line.mainImageUrl) ?? "/file.svg"}
                alt={line.productNameSnapshot || "Produkt"}
                fill
                unoptimized
                sizes="88px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[10px] text-zinc-500">Brak zdjęcia</div>
            )}
          </div>

          <div className="text-sm text-zinc-700">
            <p className="font-semibold text-zinc-900">{line.productNameSnapshot || "Produkt"}</p>
            <p className="text-xs text-zinc-500">SKU: {line.skuSnapshot || "-"}</p>
            <p className="mt-1">Ilość: {line.quantityRequested}</p>
            <p className="text-xs text-zinc-500">Powód: {line.reasonCode}</p>
            {line.customerNote && <p className="mt-1 text-xs text-zinc-500">Wiadomość klienta: {line.customerNote}</p>}
            {line.inspectionNote && <p className="mt-1 text-xs text-zinc-500">Inspekcja: {line.inspectionNote}</p>}
          </div>

          <div className="text-right font-semibold text-zinc-900">
            {formatMoney(line.lineRefundAmount ?? line.unitPriceSnapshot * line.quantityRequested)}
          </div>
        </div>
      ))}
    </div>
  );
}