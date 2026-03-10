import { formatMoney } from "@/lib/format/money";
import type { ReturnRequestLineDto } from "@/lib/api/returns";

type Props = {
  lines: ReturnRequestLineDto[];
};

export function ReturnLineTable({ lines }: Props) {
  if (lines.length === 0) return <p className="text-sm text-slate-400">Brak pozycji.</p>;

  return (
    <div className="space-y-2">
      {lines.map((line) => (
        <div key={line.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-sm text-slate-300">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Ilość: {line.quantityRequested}</span>
            <span>{formatMoney(line.lineRefundAmount ?? line.unitPriceSnapshot * line.quantityRequested)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Powód: {line.reasonCode}</p>
          {line.inspectionNote && <p className="mt-1 text-xs text-slate-400">Inspekcja: {line.inspectionNote}</p>}
        </div>
      ))}
    </div>
  );
}
